import { app, defaultAccountForm, notify, updateState } from "../state.js";
import { addMonthsIso, nowIso, numberFromInput, todayIso, uid } from "../utils.js";

export function handleAddSupplierForFinance() {
  const name = app.supplierName.trim();
  if (!name) {
    notify("error", "Informe o nome do fornecedor.");
    return;
  }

  const supplier = {
    id: uid("sup"),
    name,
    cnpj: "",
    phone: "",
    email: "",
    address: "",
    note: "",
    active: true,
  };

  updateState((current) => ({
    ...current,
    suppliers: [supplier, ...current.suppliers],
  }));
  app.accountForm.supplierId = supplier.id;
  app.supplierName = "";
  notify("success", "Fornecedor cadastrado.");
}

export function addAccount(event) {
  event.preventDefault();
  const form = app.accountForm;

  if (!form.description.trim()) {
    notify("error", "Informe a descricao da conta.");
    return;
  }

  const category = form.category === "Outra categoria" ? form.customCategory.trim() : form.category.trim();
  const supplier = app.state.suppliers.find((item) => item.id === form.supplierId);
  const expenseType =
    category === "Despesa fixa"
      ? form.fixedExpenseType === "Outro tipo"
        ? form.customFixedExpenseType.trim()
        : form.fixedExpenseType
      : "";

  if (!category) {
    notify("error", "Informe a categoria da conta.");
    return;
  }

  if (category === "Despesa fixa" && !expenseType) {
    notify("error", "Informe o tipo da despesa fixa.");
    return;
  }

  if (category === "Fornecedor" && !supplier) {
    notify("error", "Selecione o fornecedor da conta.");
    return;
  }

  const totalAmount = numberFromInput(form.amount);
  const installmentsTotal = Math.max(1, Math.floor(numberFromInput(form.installments)));

  if (totalAmount <= 0) {
    notify("error", "Informe o valor da conta.");
    return;
  }

  if (installmentsTotal > 60) {
    notify("error", "Informe no maximo 60 parcelas.");
    return;
  }

  const totalCents = Math.round(totalAmount * 100);
  const baseCents = Math.floor(totalCents / installmentsTotal);
  const remainderCents = totalCents % installmentsTotal;
  const createdAt = nowIso();
  const accountStatus = form.paidNow ? "Paga" : "Pendente";
  const paymentMethod = form.paidNow ? form.paymentMethod : "";
  const paidAt = form.paidNow ? todayIso() : "";

  const accounts = Array.from({ length: installmentsTotal }, (_, index) => {
    const installmentNumber = index + 1;
    const cents = baseCents + (index < remainderCents ? 1 : 0);
    const description =
      installmentsTotal > 1
        ? `${form.description.trim()} (${installmentNumber}/${installmentsTotal})`
        : form.description.trim();

    return {
      id: uid("acc"),
      description,
      category,
      expenseType,
      supplierId: category === "Fornecedor" ? supplier?.id ?? "" : "",
      supplierName: category === "Fornecedor" ? supplier?.name ?? "" : "",
      installmentNumber,
      installmentsTotal,
      amount: cents / 100,
      dueDate: addMonthsIso(form.dueDate, index),
      status: accountStatus,
      createdAt,
      paidAt,
      paymentMethod,
      note: form.note.trim(),
    };
  });

  updateState((current) => ({
    ...current,
    accountsPayable: [...accounts, ...current.accountsPayable],
  }));
  app.accountForm = defaultAccountForm();
  notify("success", form.paidNow ? "Conta lancada como paga." : "Conta cadastrada.");
}

export function markAccountPaid(accountId, payment = "Pix") {
  updateState((current) => ({
    ...current,
    accountsPayable: current.accountsPayable.map((account) =>
      account.id === accountId
        ? {
            ...account,
            status: "Paga",
            paidAt: todayIso(),
            paymentMethod: payment,
          }
        : account,
    ),
  }));
  notify("success", "Conta marcada como paga.");
}

export function cancelAccount(accountId) {
  updateState((current) => ({
    ...current,
    accountsPayable: current.accountsPayable.map((account) =>
      account.id === accountId ? { ...account, status: "Cancelada" } : account,
    ),
  }));
  notify("success", "Conta cancelada.");
}

export function deleteAccount(accountId) {
  const account = app.state.accountsPayable.find((item) => item.id === accountId);

  if (!account) {
    return;
  }

  if (!confirm(`Excluir definitivamente a conta "${account.description}"?`)) {
    return;
  }

  updateState((current) => ({
    ...current,
    accountsPayable: current.accountsPayable.filter((item) => item.id !== accountId),
  }));
  notify("success", "Conta excluida.");
}

