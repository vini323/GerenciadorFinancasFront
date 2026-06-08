import { useCallback, useEffect, useMemo, useState } from "react";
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
  View,
} from "react-native";
import type { Cliente, Produto, SaleInput, Venda, Vendedor } from "@/src/types/entities";
import { Colors } from "@/src/constants/theme";
import {
  createVenda,
  deleteVenda,
  listClientes,
  listProdutos,
  listVendedores,
  listVendas,
  parseSaleItems,
  updateVenda,
} from "@/src/services/appwriteCrud";

type FormState = { cliente: string; vendedor: string; itensSelecionados: string[] };
const initialForm: FormState = { cliente: "", vendedor: "", itensSelecionados: [] };

export default function VendasScreen() {
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSale, setEditingSale] = useState<Venda | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [selectorType, setSelectorType] = useState<"cliente" | "vendedor" | "produtos">("cliente");

  const produtosNomes = useMemo(() => produtos.map((p) => p.nome).filter(Boolean) as string[], [produtos]);

  const loadBaseData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const [vendasData, clientesData, produtosData, vendedoresData] = await Promise.all([
        listVendas(), listClientes(), listProdutos(), listVendedores(),
      ]);
      setVendas(vendasData); setClientes(clientesData); setProdutos(produtosData); setVendedores(vendedoresData);
      setErrorMessage(null);
    } catch {
      setErrorMessage("Erro ao carregar dados.");
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadBaseData(); }, [loadBaseData]);

  function openCreate() { setEditingSale(null); setForm(initialForm); setModalVisible(true); }
  function openEdit(venda: Venda) {
    setEditingSale(venda);
    setForm({ cliente: venda.cliente ?? "", vendedor: venda.vendedor ?? "", itensSelecionados: parseSaleItems(venda) });
    setModalVisible(true);
  }
  function closeModal() { setModalVisible(false); setEditingSale(null); setForm(initialForm); }
  function openSelector(type: "cliente" | "vendedor" | "produtos") { setSelectorType(type); setSelectorVisible(true); }
  function closeSelector() { setSelectorVisible(false); }
  function toggleProduto(nome: string) {
    setForm((prev) => ({
      ...prev,
      itensSelecionados: prev.itensSelecionados.includes(nome)
        ? prev.itensSelecionados.filter((i) => i !== nome)
        : [...prev.itensSelecionados, nome],
    }));
  }

  function buildPayload(): SaleInput | null {
    if (!form.cliente || !form.vendedor || form.itensSelecionados.length === 0) {
      Alert.alert("Campos obrigatórios", "Preencha cliente, vendedor e pelo menos um produto.");
      return null;
    }
    return { cliente: form.cliente.trim(), vendedor: form.vendedor.trim(), itens: form.itensSelecionados };
  }

  async function handleSave() {
    const payload = buildPayload();
    if (!payload) return;
    try {
      setSaving(true);
      if (editingSale) await updateVenda(editingSale.$id, payload);
      else await createVenda(payload);
      closeModal(); await loadBaseData();
    } catch {
      Alert.alert("Erro", "Não foi possível salvar a venda.");
    } finally { setSaving(false); }
  }

  function handleDelete(venda: Venda) {
    Alert.alert("Excluir venda", "Deseja remover esta venda?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: async () => { try { await deleteVenda(venda.$id); await loadBaseData(); } catch { Alert.alert("Erro", "Não foi possível excluir."); } } },
    ]);
  }

  const selectorTitle = selectorType === "cliente" ? "Selecione um cliente" : selectorType === "vendedor" ? "Selecione um vendedor" : "Selecione os produtos";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>REGISTROS</Text>
          <Text style={styles.headerTitle}>Vendas</Text>
        </View>
        <Pressable style={styles.addButton} onPress={openCreate}>
          <Text style={styles.addButtonText}>+ Nova</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#C9A84C" style={{ marginTop: 40 }} />
      ) : errorMessage ? (
        <Text style={styles.error}>{errorMessage}</Text>
      ) : (
        <FlatList
          data={vendas}
          keyExtractor={(item) => item.$id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadBaseData(true)} tintColor="#C9A84C" />}
          ListEmptyComponent={<Text style={styles.empty}>Nenhuma venda cadastrada.</Text>}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => {
            const itens = parseSaleItems(item);
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardBadge}><Text style={styles.cardBadgeText}>VENDA</Text></View>
                  <View style={styles.cardActions}>
                    <Pressable style={styles.editBtn} onPress={() => openEdit(item)}>
                      <Text style={styles.editBtnText}>Editar</Text>
                    </Pressable>
                    <Pressable style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                      <Text style={styles.deleteBtnText}>Excluir</Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Cliente</Text>
                  <Text style={styles.cardValue}>{item.cliente ?? "-"}</Text>
                </View>
                <View style={styles.cardDivider} />
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Vendedor</Text>
                  <Text style={styles.cardValue}>{item.vendedor ?? "-"}</Text>
                </View>
                <View style={styles.cardDivider} />
                <View style={styles.cardRow}>
                  <Text style={styles.cardLabel}>Produtos</Text>
                  <Text style={styles.cardValue}>{itens.length > 0 ? itens.join(", ") : "Sem itens"}</Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Modal de criação/edição */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <View style={styles.modalIndicator} />
                <Text style={styles.modalTitle}>{editingSale ? "Editar venda" : "Nova venda"}</Text>
                <Text style={styles.modalSubtitle}>Selecione os dados da venda</Text>
              </View>

              <Text style={styles.label}>Cliente *</Text>
              <Pressable style={styles.selectInput} onPress={() => openSelector("cliente")}>
                <Text style={form.cliente ? styles.selectValue : styles.selectPlaceholder}>
                  {form.cliente || "Toque para selecionar"}
                </Text>
                <Text style={styles.selectArrow}>›</Text>
              </Pressable>

              <Text style={styles.label}>Vendedor *</Text>
              <Pressable style={styles.selectInput} onPress={() => openSelector("vendedor")}>
                <Text style={form.vendedor ? styles.selectValue : styles.selectPlaceholder}>
                  {form.vendedor || "Toque para selecionar"}
                </Text>
                <Text style={styles.selectArrow}>›</Text>
              </Pressable>

              <Text style={styles.label}>Produtos *</Text>
              <Pressable style={[styles.selectInput, { minHeight: 60 }]} onPress={() => openSelector("produtos")}>
                <Text style={form.itensSelecionados.length > 0 ? styles.selectValue : styles.selectPlaceholder}>
                  {form.itensSelecionados.length > 0 ? form.itensSelecionados.join(", ") : "Toque para selecionar"}
                </Text>
                <Text style={styles.selectArrow}>›</Text>
              </Pressable>

              <Pressable style={[styles.saveButton, saving && styles.saveButtonDisabled]} onPress={handleSave} disabled={saving}>
                <Text style={styles.saveButtonText}>{saving ? "Salvando..." : "Salvar venda"}</Text>
              </Pressable>
              <Pressable style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal seletor */}
      <Modal visible={selectorVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.selectorCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalIndicator} />
              <Text style={styles.modalTitle}>{selectorTitle}</Text>
            </View>
            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {selectorType === "cliente" && clientes.map((c) => {
                const nome = c.nome ?? "";
                const sel = form.cliente === nome;
                return (
                  <Pressable key={c.$id} style={[styles.selectorOption, sel && styles.selectorOptionSelected]}
                    onPress={() => { setForm((p) => ({ ...p, cliente: nome })); closeSelector(); }}>
                    <Text style={styles.selectorOptionText}>{nome || "Sem nome"}</Text>
                    {sel && <Text style={styles.selectorCheck}>✓</Text>}
                  </Pressable>
                );
              })}
              {selectorType === "vendedor" && vendedores.map((v) => {
                const nome = v.nome ?? "";
                const sel = form.vendedor === nome;
                return (
                  <Pressable key={v.$id} style={[styles.selectorOption, sel && styles.selectorOptionSelected]}
                    onPress={() => { setForm((p) => ({ ...p, vendedor: nome })); closeSelector(); }}>
                    <Text style={styles.selectorOptionText}>{nome || "Sem nome"}</Text>
                    {sel && <Text style={styles.selectorCheck}>✓</Text>}
                  </Pressable>
                );
              })}
              {selectorType === "produtos" && produtosNomes.map((nome) => {
                const sel = form.itensSelecionados.includes(nome);
                return (
                  <Pressable key={nome} style={[styles.selectorOption, sel && styles.selectorOptionSelected]}
                    onPress={() => toggleProduto(nome)}>
                    <Text style={styles.selectorOptionText}>{nome}</Text>
                    {sel && <Text style={styles.selectorCheck}>✓</Text>}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable style={styles.saveButton} onPress={closeSelector}>
              <Text style={styles.saveButtonText}>Confirmar</Text>
            </Pressable>
          </View>
        </View>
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
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    overflow: "hidden",
  },
  cardTop: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: "#F5F5F7",
  },
  cardBadge: { backgroundColor: GOLD_LIGHT, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  cardBadgeText: { color: GOLD, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  cardActions: { flexDirection: "row", gap: 8 },
  editBtn: { backgroundColor: GOLD_LIGHT, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  editBtnText: { color: GOLD, fontWeight: "600", fontSize: 13 },
  deleteBtn: { backgroundColor: "#FFF0F0", paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  deleteBtnText: { color: "#C0392B", fontWeight: "600", fontSize: 13 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 11 },
  cardLabel: { fontSize: 13, color: GRAY, fontWeight: "500" },
  cardValue: { fontSize: 13, color: DARK, fontWeight: "600", maxWidth: "60%", textAlign: "right" },
  cardDivider: { height: 1, backgroundColor: "#F5F5F7", marginHorizontal: 16 },
  error: { color: "#C0392B", textAlign: "center", marginTop: 40, fontSize: 14 },
  empty: { textAlign: "center", marginTop: 60, color: GRAY, fontSize: 15 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: WHITE, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: "90%" },
  selectorCard: { backgroundColor: WHITE, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: "80%" },
  modalHeader: { alignItems: "center", marginBottom: 20 },
  modalIndicator: { width: 40, height: 4, backgroundColor: "#E5E5EA", borderRadius: 2, marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: "700", color: DARK },
  modalSubtitle: { fontSize: 14, color: GRAY, marginTop: 4 },
  label: { fontSize: 13, fontWeight: "600", color: GRAY, marginBottom: 8, marginTop: 4, letterSpacing: 0.5 },
  selectInput: {
    borderWidth: 1.5, borderColor: "#E5E5EA", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 13, marginBottom: 16,
    backgroundColor: BG, flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  selectPlaceholder: { color: "#ADADB8", fontSize: 15, flex: 1 },
  selectValue: { color: DARK, fontSize: 15, fontWeight: "500", flex: 1 },
  selectArrow: { color: GOLD, fontSize: 22, fontWeight: "300" },
  selectorOption: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    borderWidth: 1.5, borderColor: "#E5E5EA", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, marginBottom: 8, backgroundColor: BG,
  },
  selectorOptionSelected: { backgroundColor: GOLD_LIGHT, borderColor: GOLD },
  selectorOptionText: { color: DARK, fontWeight: "500", fontSize: 15 },
  selectorCheck: { color: GOLD, fontWeight: "700", fontSize: 16 },
  saveButton: { backgroundColor: GOLD, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 12 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: WHITE, fontWeight: "700", fontSize: 16 },
  cancelButton: { paddingVertical: 14, alignItems: "center" },
  cancelButtonText: { color: GRAY, fontWeight: "600", fontSize: 15 },
});
