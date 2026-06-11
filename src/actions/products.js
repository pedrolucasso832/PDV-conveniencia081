import { app, blankProductForm, notify, requestRender, updateState } from "../state.js";
import { nowIso, numberFromInput, uid } from "../utils.js";

export function handleAddCategory() {
  const name = app.categoryName.trim();
  if (!name) {
    notify("error", "Informe o nome da categoria.");
    return;
  }

  updateState((current) => ({
    ...current,
    categories: [...current.categories, { id: uid("cat"), name, active: true }],
  }));
  app.categoryName = "";
  notify("success", "Categoria cadastrada.");
}

export function handleAddSupplier() {
  const name = app.supplierName.trim();
  if (!name) {
    notify("error", "Informe o nome do fornecedor.");
    return;
  }

  updateState((current) => ({
    ...current,
    suppliers: [
      ...current.suppliers,
      {
        id: uid("sup"),
        name,
        cnpj: "",
        phone: "",
        email: "",
        address: "",
        note: "",
        active: true,
      },
    ],
  }));
  app.supplierName = "";
  notify("success", "Fornecedor cadastrado.");
}

export function saveProduct(event) {
  event.preventDefault();

  if (!app.currentUser) {
    return;
  }

  const form = app.productForm;
  const name = form.name.trim();
  const barcode = form.barcode.trim();

  if (!name || !barcode) {
    notify("error", "Informe nome e codigo de barras.");
    return;
  }

  const costPrice = numberFromInput(form.costPrice);
  const salePrice = numberFromInput(form.salePrice);
  const stock = Math.max(0, numberFromInput(form.stock));
  const minStock = Math.max(0, numberFromInput(form.minStock));

  if (salePrice <= 0) {
    notify("error", "Informe o preco de venda.");
    return;
  }

  const changed = updateState((current) => {
    const editing = current.products.find((product) => product.id === form.id);

    if (!editing && current.products.some((product) => product.barcode === barcode)) {
      notify("error", "Ja existe produto com esse codigo.");
      return current;
    }

    if (editing && current.products.some((product) => product.id !== editing.id && product.barcode === barcode)) {
      notify("error", "Ja existe produto com esse codigo.");
      return current;
    }

    if (editing) {
      const stockChanged = editing.stock !== stock;
      const nextProducts = current.products.map((product) =>
        product.id === editing.id
          ? {
              ...product,
              name,
              barcode,
              categoryId: form.categoryId,
              supplierId: form.supplierId,
              costPrice,
              salePrice,
              stock,
              minStock,
              expiryDate: form.expiryDate,
            }
          : product,
      );

      return {
        ...current,
        products: nextProducts,
        stockMovements: stockChanged
          ? [
              {
                id: uid("mov"),
                productId: editing.id,
                productName: name,
                type: "Ajuste",
                quantity: Math.abs(stock - editing.stock),
                previousStock: editing.stock,
                currentStock: stock,
                createdAt: nowIso(),
                userId: app.currentUser.id,
                note: "Ajuste no cadastro do produto",
              },
              ...current.stockMovements,
            ]
          : current.stockMovements,
      };
    }

    const product = {
      id: uid("prd"),
      name,
      barcode,
      categoryId: form.categoryId,
      supplierId: form.supplierId,
      costPrice,
      salePrice,
      stock,
      minStock,
      expiryDate: form.expiryDate,
      status: "Ativo",
    };

    return {
      ...current,
      products: [product, ...current.products],
      stockMovements:
        stock > 0
          ? [
              {
                id: uid("mov"),
                productId: product.id,
                productName: product.name,
                type: "Entrada",
                quantity: stock,
                previousStock: 0,
                currentStock: stock,
                createdAt: nowIso(),
                userId: app.currentUser.id,
                note: "Estoque inicial",
              },
              ...current.stockMovements,
            ]
          : current.stockMovements,
    };
  });

  if (!changed) {
    return;
  }

  const wasEditing = Boolean(form.id);
  app.productForm = blankProductForm(app.state);
  notify("success", wasEditing ? "Produto atualizado." : "Produto cadastrado.");
}

export function editProduct(product) {
  app.productForm = {
    id: product.id,
    name: product.name,
    barcode: product.barcode,
    categoryId: product.categoryId,
    supplierId: product.supplierId,
    costPrice: String(product.costPrice),
    salePrice: String(product.salePrice),
    stock: String(product.stock),
    minStock: String(product.minStock),
    expiryDate: product.expiryDate,
  };
  app.activeModule = "products";
  requestRender();
}

export function toggleProduct(product) {
  updateState((current) => ({
    ...current,
    products: current.products.map((item) =>
      item.id === product.id ? { ...item, status: item.status === "Ativo" ? "Inativo" : "Ativo" } : item,
    ),
  }));
  notify("success", product.status === "Ativo" ? "Produto desativado." : "Produto reativado.");
}

export function deleteProduct(product) {
  const hasSaleHistory = app.state.sales.some((sale) => sale.items.some((item) => item.productId === product.id));

  if (app.cart.some((item) => item.productId === product.id)) {
    notify("error", "Remova o produto do carrinho antes de excluir.");
    return;
  }

  if (hasSaleHistory) {
    if (!confirm(`"${product.name}" ja foi vendido. Desativar o produto para preservar o historico?`)) {
      return;
    }

    updateState((current) => ({
      ...current,
      products: current.products.map((item) => (item.id === product.id ? { ...item, status: "Inativo" } : item)),
    }));
    notify("success", "Produto desativado para preservar o historico.");
    return;
  }

  if (!confirm(`Excluir definitivamente o produto "${product.name}"?`)) {
    return;
  }

  updateState((current) => ({
    ...current,
    products: current.products.filter((item) => item.id !== product.id),
    stockMovements: current.stockMovements.filter((movement) => movement.productId !== product.id),
  }));

  if (app.productForm.id === product.id) {
    app.productForm = blankProductForm(app.state);
  }

  notify("success", "Produto excluido.");
}

