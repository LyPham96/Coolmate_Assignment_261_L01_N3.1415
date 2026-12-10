export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  CHO_XAC_NHAN: { label: "Chờ xác nhận", tone: "wait" },
  DANG_CHUAN_BI: { label: "Đang chuẩn bị", tone: "prep" },
  DANG_GIAO: { label: "Đang giao", tone: "ship" },
  HOAN_THANH: { label: "Hoàn thành", tone: "done" },
  DA_HUY: { label: "Đã hủy", tone: "cancel" },
};

export const PAYMENT_STATUS: Record<string, string> = {
  CHO_XU_LY: "Chờ xử lý",
  THANH_CONG: "Thành công",
  THAT_BAI: "Thất bại",
};

export const PAYMENT_METHOD: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  CHUYEN_KHOAN: "Chuyển khoản ngân hàng",
  VI_DIEN_TU: "Ví điện tử",
};

export const RETURN_STATUS: Record<string, string> = {
  CHO_XU_LY: "Chờ xử lý",
  DA_DUYET: "Đã duyệt",
  TU_CHOI: "Từ chối",
  HOAN_TAT: "Hoàn tất",
};

export const RETURN_TYPE: Record<string, string> = {
  DOI_SIZE: "Đổi size",
  DOI_MAU: "Đổi màu",
  DOI_SAN_PHAM: "Đổi sản phẩm",
  HOAN_TIEN: "Hoàn tiền",
};

export const PERMISSIONS = {
  PRODUCT: "QUAN_LY_SAN_PHAM",
  ORDER: "QUAN_LY_DON_HANG",
  CATEGORY: "QUAN_LY_DANH_MUC",
  MARKETING: "QUAN_LY_KHUYEN_MAI",
  ACCOUNT: "QUAN_LY_TAI_KHOAN",
  SUPPORT: "XU_LY_DOI_TRA",
  REPORT: "XEM_BAO_CAO",
} as const;

export const SHIPPING_FEE = 20000;

export const COLOR_HEX: Record<string, string> = {
  Đen: "#111111",
  Trắng: "#ffffff",
  "Xanh Navy": "#1c2b4a",
  Xám: "#8c8c8c",
  Đỏ: "#c62828",
  Xanh: "#2b6cb0",
  Be: "#c8b28a",
  Nâu: "#6b4b2a",
};
