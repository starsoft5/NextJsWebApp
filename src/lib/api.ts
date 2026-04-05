import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://localhost:5001/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// ── User API ──
export interface User {
  user_Id: number;
  name: string;
  email: string;
  phone: string;
}

export const userApi = {
  getAll: () => api.get<User[]>("/user"),
  getById: (id: number) => api.get<User>(`/user/${id}`),
  create: (data: Omit<User, "user_Id">) => api.post<User>("/user", data),
  update: (id: number, data: Omit<User, "user_Id">) =>
    api.put<User>(`/user/${id}`, data),
  delete: (id: number) => api.delete(`/user/${id}`),
};

// ── Inventory API ──
export interface InventoryItem {
  inventoryItem_Id: number;
  name: string;
  description: string;
  quantity: number;
  price: number;
  sku: string;
}

export const inventoryApi = {
  getAll: () => api.get<InventoryItem[]>("/InventoryItem"),
  getById: (id: number) => api.get<InventoryItem>(`/InventoryItem/${id}`),
  create: (data: Omit<InventoryItem, "inventoryItem_Id">) =>
    api.post<InventoryItem>("/InventoryItem", data),
  update: (id: number, data: Omit<InventoryItem, "inventoryItem_Id">) =>
    api.put<InventoryItem>(`/InventoryItem/${id}`, data),
  delete: (id: number) => api.delete(`/InventoryItem/${id}`),
};

// ── Order API ──
export interface OrderItem {
  orderItem_Id?: number;
  order_Id?: number;
  inventoryItem_Id?: number;
  productName?: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  order_Id: number;
  orderDate: string;
  customerName: string;
  totalAmount: number;
  status?: string;
  orderItems: OrderItem[];
}

export const orderApi = {
  getAll: () => api.get<Order[]>("/order"),
  getById: (id: number) => api.get<Order>(`/order/${id}`),
  create: (data: Omit<Order, "order_Id">) => api.post<Order>("/order", data),
  update: (id: number, data: Omit<Order, "order_Id">) =>
    api.put<Order>(`/order/${id}`, data),
  delete: (id: number) => api.delete(`/order/${id}`),
};

export default api;
