import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Produto } from "@/src/types/entities";
import { Colors } from "@/src/constants/theme";
import {
  createProduto,
  deleteProduto,
  listProdutos,
  updateProduto,
} from "@/src/services/appwriteCrud";

type FormState = { nome: string; preco: string; imagem: string };
const initialForm: FormState = { nome: "", preco: "", imagem: "" };

export default function ProdutosScreen() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Produto | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);

  const loadProdutos = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await listProdutos();
      setProdutos(data);
      setErrorMessage(null);
    } catch {
      setErrorMessage("Não foi possível carregar os produtos.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadProdutos(); }, [loadProdutos]);

  function openCreate() {
    setEditing(null);
    setForm(initialForm);
    setModalVisible(true);
  }

  function openEdit(produto: Produto) {
    setEditing(produto);
    setForm({ nome: produto.nome ?? "", preco: produto.preco ?? "", imagem: produto.imagem ?? "" });
    setModalVisible(true);
  }

  function closeModal() {
    setModalVisible(false);
    setEditing(null);
    setForm(initialForm);
  }

  async function handleSave() {
    if (!form.nome.trim()) {
      Alert.alert("Campo obrigatório", "Informe o nome do produto.");
      return;
    }
    const precoNormalizado = form.preco.trim().replace(",", ".");
    const precoNum = parseFloat(precoNormalizado);
    if (!precoNormalizado || isNaN(precoNum) || precoNum < 0) {
      Alert.alert("Preço inválido", "Informe um valor numérico válido (ex: 29,90).");
      return;
    }
    try {
      setSaving(true);
      const payload = { nome: form.nome.trim(), preco: precoNormalizado, imagem: form.imagem.trim() || undefined };
      if (editing) await updateProduto(editing.$id, payload);
      else await createProduto(payload);
      closeModal();
      await loadProdutos();
    } catch {
      Alert.alert("Erro", "Não foi possível salvar o produto.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(produto: Produto) {
    Alert.alert("Excluir produto", `Deseja remover "${produto.nome}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive",
        onPress: async () => {
          try { await deleteProduto(produto.$id); await loadProdutos(); }
          catch { Alert.alert("Erro", "Não foi possível excluir."); }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>CATÁLOGO</Text>
          <Text style={styles.headerTitle}>Produtos</Text>
        </View>
        <Pressable style={styles.addButton} onPress={openCreate}>
          <Text style={styles.addButtonText}>+ Novo</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#C9A84C" style={{ marginTop: 40 }} />
      ) : errorMessage ? (
        <Text style={styles.error}>{errorMessage}</Text>
      ) : (
        <FlatList
          data={produtos}
          keyExtractor={(item) => item.$id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadProdutos(true)} tintColor="#C9A84C" />}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum produto cadastrado.</Text>}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardIcon}>
                <Text style={styles.cardIconText}>📱</Text>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardName}>{item.nome ?? "Sem nome"}</Text>
                <Text style={styles.cardPrice}>R$ {item.preco ?? "-"}</Text>
              </View>
              <View style={styles.cardActions}>
                <Pressable style={styles.editBtn} onPress={() => openEdit(item)}>
                  <Text style={styles.editBtnText}>Editar</Text>
                </Pressable>
                <Pressable style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                  <Text style={styles.deleteBtnText}>Excluir</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <View style={styles.modalIndicator} />
                <Text style={styles.modalTitle}>{editing ? "Editar produto" : "Novo produto"}</Text>
                <Text style={styles.modalSubtitle}>Preencha os dados abaixo</Text>
              </View>

              <Text style={styles.label}>Nome *</Text>
              <TextInput style={styles.input} placeholder="Ex: iPhone 15 Pro" placeholderTextColor="#ADADB8" value={form.nome} onChangeText={(v) => setForm((p) => ({ ...p, nome: v }))} />

              <Text style={styles.label}>Preço *</Text>
              <TextInput style={styles.input} placeholder="0,00" placeholderTextColor="#ADADB8" keyboardType="decimal-pad" value={form.preco} onChangeText={(v) => setForm((p) => ({ ...p, preco: v }))} />

              <Text style={styles.label}>URL da imagem</Text>
              <TextInput style={styles.input} placeholder="https://..." placeholderTextColor="#ADADB8" keyboardType="url" autoCapitalize="none" value={form.imagem} onChangeText={(v) => setForm((p) => ({ ...p, imagem: v }))} />

              <Pressable style={[styles.saveButton, saving && styles.saveButtonDisabled]} onPress={handleSave} disabled={saving}>
                <Text style={styles.saveButtonText}>{saving ? "Salvando..." : "Salvar"}</Text>
              </Pressable>
              <Pressable style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const { gold: GOLD, goldLight: GOLD_LIGHT, bg: BG, white: WHITE, dark: DARK, gray: GRAY } = Colors;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16,
    backgroundColor: WHITE, borderBottomWidth: 1, borderBottomColor: "#E5E5EA",
  },
  headerLabel: { fontSize: 11, fontWeight: "600", color: GOLD, letterSpacing: 1.5 },
  headerTitle: { fontSize: 26, fontWeight: "700", color: DARK, marginTop: 2 },
  addButton: { backgroundColor: GOLD, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  addButtonText: { color: WHITE, fontWeight: "700", fontSize: 14 },
  card: {
    backgroundColor: WHITE, borderRadius: 16, marginHorizontal: 16, marginTop: 12,
    flexDirection: "row", alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  cardIcon: {
    width: 56, height: 56, borderRadius: 14, backgroundColor: GOLD_LIGHT,
    alignItems: "center", justifyContent: "center", margin: 12,
  },
  cardIconText: { fontSize: 26 },
  cardContent: { flex: 1, paddingVertical: 16 },
  cardName: { fontSize: 15, fontWeight: "600", color: DARK, marginBottom: 4 },
  cardPrice: { fontSize: 15, fontWeight: "700", color: GOLD },
  cardActions: { flexDirection: "column", gap: 6, paddingRight: 12, paddingVertical: 12 },
  editBtn: { backgroundColor: GOLD_LIGHT, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  editBtnText: { color: GOLD, fontWeight: "600", fontSize: 13 },
  deleteBtn: { backgroundColor: "#FFF0F0", paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  deleteBtnText: { color: "#C0392B", fontWeight: "600", fontSize: 13 },
  error: { color: "#C0392B", textAlign: "center", marginTop: 40, fontSize: 14 },
  empty: { textAlign: "center", marginTop: 60, color: GRAY, fontSize: 15 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: WHITE, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: "85%" },
  modalHeader: { alignItems: "center", marginBottom: 24 },
  modalIndicator: { width: 40, height: 4, backgroundColor: "#E5E5EA", borderRadius: 2, marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: "700", color: DARK },
  modalSubtitle: { fontSize: 14, color: GRAY, marginTop: 4 },
  label: { fontSize: 13, fontWeight: "600", color: GRAY, marginBottom: 8, marginTop: 4, letterSpacing: 0.5 },
  input: {
    borderWidth: 1.5, borderColor: "#E5E5EA", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 13, marginBottom: 16,
    backgroundColor: BG, fontSize: 15, color: DARK,
  },
  saveButton: { backgroundColor: GOLD, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: WHITE, fontWeight: "700", fontSize: 16 },
  cancelButton: { paddingVertical: 14, alignItems: "center", marginTop: 8 },
  cancelButtonText: { color: GRAY, fontWeight: "600", fontSize: 15 },
});
