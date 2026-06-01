import { ID, Query } from "react-native-appwrite";
import { appwriteConfig, databases } from "@/src/lib/appwrite";
import type {
  Cliente,
  Produto,
  SaleInput,
  Venda,
  Vendedor,
} from "@/src/types/entities";

export function parseSaleItems(venda: Venda): string[] {
  const rawItems = venda[appwriteConfig.fields.saleItems as keyof Venda] ?? venda.itens ?? venda["itens[]"];

  if (Array.isArray(rawItems)) {
    return rawItems.map((item) => String(item));
  }

  if (typeof rawItems !== "string" || rawItems.trim() === "") {
    return [];
  }

  try {
    const parsed = JSON.parse(rawItems);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item));
    }
  } catch {
    // fallback
  }

  return rawItems
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// ── Clientes ──────────────────────────────────────────────────────────────────

export async function listClientes() {
  const response = await databases.listDocuments<Cliente>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.clientes,
    [Query.orderDesc("$createdAt"), Query.limit(100)],
  );
  return response.documents;
}

export async function createCliente(data: { nome: string; telefone: string }) {
  return databases.createDocument<Cliente>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.clientes,
    ID.unique(),
    data,
  );
}

export async function updateCliente(id: string, data: { nome: string; telefone: string }) {
  return databases.updateDocument<Cliente>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.clientes,
    id,
    data,
  );
}

export async function deleteCliente(id: string) {
  return databases.deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.clientes,
    id,
  );
}

// ── Produtos ──────────────────────────────────────────────────────────────────

export async function listProdutos() {
  const response = await databases.listDocuments<Produto>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.produtos,
    [Query.orderDesc("$createdAt"), Query.limit(100)],
  );
  return response.documents;
}

export async function createProduto(data: { nome: string; preco: string; imagem?: string }) {
  return databases.createDocument<Produto>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.produtos,
    ID.unique(),
    data,
  );
}

export async function updateProduto(id: string, data: { nome: string; preco: string; imagem?: string }) {
  return databases.updateDocument<Produto>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.produtos,
    id,
    data,
  );
}

export async function deleteProduto(id: string) {
  return databases.deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.produtos,
    id,
  );
}

// ── Vendedores ────────────────────────────────────────────────────────────────

export async function listVendedores() {
  const response = await databases.listDocuments<Vendedor>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendedores,
    [Query.orderDesc("$createdAt"), Query.limit(100)],
  );
  return response.documents;
}

export async function createVendedor(data: { nome: string; telefone: string }) {
  return databases.createDocument<Vendedor>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendedores,
    ID.unique(),
    data,
  );
}

export async function updateVendedor(id: string, data: { nome: string; telefone: string }) {
  return databases.updateDocument<Vendedor>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendedores,
    id,
    data,
  );
}

export async function deleteVendedor(id: string) {
  return databases.deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendedores,
    id,
  );
}

// ── Vendas ────────────────────────────────────────────────────────────────────

export async function listVendas() {
  const response = await databases.listDocuments<Venda>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendas,
    [Query.orderDesc("$createdAt"), Query.limit(100)],
  );
  return response.documents;
}

export async function createVenda(input: SaleInput) {
  const payload = {
    [appwriteConfig.fields.saleClient]: input.cliente,
    [appwriteConfig.fields.saleSeller]: input.vendedor,
    [appwriteConfig.fields.saleItems]: JSON.stringify(input.itens),
  };

  return databases.createDocument<Venda>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendas,
    ID.unique(),
    payload,
  );
}

export async function updateVenda(vendaId: string, input: SaleInput) {
  const payload = {
    [appwriteConfig.fields.saleClient]: input.cliente,
    [appwriteConfig.fields.saleSeller]: input.vendedor,
    [appwriteConfig.fields.saleItems]: JSON.stringify(input.itens),
  };

  return databases.updateDocument<Venda>(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendas,
    vendaId,
    payload,
  );
}

export async function deleteVenda(vendaId: string) {
  return databases.deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.vendas,
    vendaId,
  );
}
