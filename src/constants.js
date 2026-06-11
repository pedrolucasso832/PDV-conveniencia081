export const navItems = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard", roles: ["Administrador", "Financeiro"] },
  { key: "products", label: "Produtos", icon: "package", roles: ["Administrador", "Estoquista"] },
  { key: "stock", label: "Estoque", icon: "warehouse", roles: ["Administrador", "Estoquista"] },
  { key: "pdv", label: "PDV", icon: "cart", roles: ["Administrador", "Operador de caixa"] },
  { key: "cash", label: "Caixa", icon: "wallet", roles: ["Administrador", "Operador de caixa"] },
  { key: "sales", label: "Vendas", icon: "receipt", roles: ["Administrador", "Operador de caixa", "Financeiro"] },
  { key: "finance", label: "Financeiro", icon: "dollar", roles: ["Administrador", "Financeiro"] },
  { key: "reports", label: "Relatorios", icon: "chart", roles: ["Administrador", "Financeiro"] },
  { key: "settings", label: "Configuracoes", icon: "settings", roles: ["Administrador"] },
];

export const paymentMethods = [
  "Dinheiro",
  "Pix",
  "Cartao de credito",
  "Cartao de debito",
  "Fiado",
  "Pagamento misto",
];

export const pdvPaymentShortcuts = [
  { key: "F4", method: "Dinheiro", label: "Dinheiro" },
  { key: "F5", method: "Pix", label: "Pix" },
  { key: "F6", method: "Cartao de credito", label: "Credito" },
  { key: "F7", method: "Cartao de debito", label: "Debito" },
];

export const stockTypes = ["Entrada", "Saida", "Ajuste", "Perda", "Devolucao"];

export const expenseCategories = [
  "Despesa fixa",
  "Fornecedor",
  "Funcionarios",
  "Compra de mercadorias",
  "Impostos",
  "Manutencao",
  "Outros",
  "Outra categoria",
];

export const fixedExpenseTypes = [
  "Aluguel",
  "Energia",
  "Agua",
  "Internet",
  "Telefone",
  "Sistema",
  "Contabilidade",
  "Limpeza",
  "Seguranca",
  "Outro tipo",
];
