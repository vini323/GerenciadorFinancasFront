import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Cliente } from "@/src/types/entities";
import {
  createCliente,
  deleteCliente,
  listClientes,
  updateCliente,
} from "@/src/services/appwriteCrud";

type FormState = { nome: string; telefone: string };
const initialForm: FormState = { nome: "", telefone: "" };

export default function ClientesScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Cliente | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);

  const loadClientes = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await listClientes();
      setClientes(data);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage("Não foi possível carregar os clientes.");
      console.error("Erro ao listar clientes:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadClientes();
  }, [loadClientes]);

  function openCreate() {
    setEditing(null);
    setForm(initialForm);
    setModalVisible(true);
  }

  function openEdit(cliente: Cliente) {
    setEditing(cliente);
    setForm({ nome: cliente.nome ?? "", telefone: cliente.telefone ?? "" });
    setModalVisible(true);
  }

  function closeModal() {
    setModalVisible(false);
    setEditing(null);
    setForm(initialForm);
  }

  async function handleSave() {
    if (!form.nome.trim()) {
      Alert.alert("Campo obrigatório", "Informe o nome do cliente.");
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        await updateCliente(editing.$id, { nome: form.nome.trim(), telefone: form.telefone.trim() });
      } else {
        await createCliente({ nome: form.nome.trim(), telefone: form.telefone.trim() });
      }
      closeModal();
      await loadClientes();
    } catch (error) {
      Alert.alert("Erro", "Não foi possível salvar o cliente.");
      console.error("Erro ao salvar cliente:", error);
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(cliente: Cliente) {
    Alert.alert("Excluir cliente", `Deseja remover "${cliente.nome ?? "este cliente"}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteCliente(cliente.$id);
            await loadClientes();
          } catch (error) {
            Alert.alert("Erro", "Não foi possível excluir o cliente.");
            console.error("Erro ao excluir cliente:", error);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clientes</Text>
        <Pressable style={styles.primaryButton} onPress={openCreate}>
          <Text style={styles.primaryButtonText}>+ Novo cliente</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#0B63F6" />
      ) : errorMessage ? (
        <Text style={styles.error}>{errorMessage}</Text>
      ) : (
        <FlatList
          data={clientes}
          keyExtractor={(item) => item.$id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadClientes(true)} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>Nenhum cliente cadastrado.</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.nome ?? "Sem nome"}</Text>
              <Text style={styles.meta}>Telefone: {item.telefone ?? "Não informado"}</Text>
              <View style={styles.actions}>
                <Pressable style={[styles.actionButton, styles.editButton]} onPress={() => openEdit(item)}>
                  <Text style={styles.actionText}>Editar</Text>
                </Pressable>
                <Pressable style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDelete(item)}>
                  <Text style={styles.actionText}>Excluir</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editing ? "Editar cliente" : "Novo cliente"}
              </Text>

              <Text style={styles.label}>Nome *</Text>
              <TextInput
                style={styles.input}
                placeholder="Nome do cliente"
                value={form.nome}
                onChangeText={(v) => setForm((p) => ({ ...p, nome: v }))}
              />

              <Text style={styles.label}>Telefone</Text>
              <TextInput
                style={styles.input}
                placeholder="(00) 00000-0000"
                keyboardType="phone-pad"
                value={form.telefone}
                onChangeText={(v) => setForm((p) => ({ ...p, telefone: v }))}
              />

              <View style={styles.modalActions}>
                <Pressable style={styles.ghostButton} onPress={closeModal}>
                  <Text style={styles.ghostButtonText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  style={[styles.primaryButton, saving && styles.disabledButton]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.primaryButtonText}>
                    {saving ? "Salvando..." : "Salvar"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#F7F8FA" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111827", flex: 1 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E7E8EC",
  },
  title: { fontSize: 16, fontWeight: "700", marginBottom: 4, color: "#222" },
  meta: { fontSize: 13, color: "#575A65" },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  actionButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  editButton: { backgroundColor: "#DBEAFE" },
  deleteButton: { backgroundColor: "#FEE2E2" },
  actionText: { fontWeight: "600", color: "#1F2937" },
  primaryButton: {
    backgroundColor: "#0B63F6",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 120,
  },
  primaryButtonText: { color: "#FFF", fontWeight: "700" },
  disabledButton: { opacity: 0.6 },
  error: { color: "#A4161A", fontWeight: "600" },
  empty: { textAlign: "center", marginTop: 20, color: "#6B7280" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 16,
  },
  modalCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    maxHeight: "85%",
  },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 12, color: "#111827" },
  label: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    backgroundColor: "#FFF",
    fontSize: 15,
    color: "#111827",
  },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 8 },
  ghostButton: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostButtonText: { color: "#374151", fontWeight: "600" },
});
