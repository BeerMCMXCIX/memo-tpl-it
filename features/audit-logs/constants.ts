export const actionLabels: Record<string, string> = {
  USER_LOGIN_FAILED: "เข้าสู่ระบบไม่สำเร็จ",
  USER_CREATED: "สร้างบัญชี",
  USER_UPDATED: "แก้ไขบัญชี",
  USER_DISABLED: "ปิดบัญชี",
  PASSWORD_CHANGED: "เปลี่ยนรหัสผ่าน",
  PASSWORD_RESET: "รีเซ็ตรหัสผ่าน",
  MEMO_CREATED: "สร้างฉบับร่าง",
  MEMO_UPDATED: "แก้ไขฉบับร่าง",
  MEMO_CORRECTED: "แก้ไขหลังออกเอกสาร",
  MEMO_ISSUED: "ออกเอกสาร",
  MEMO_CANCELLED: "ยกเลิกเอกสาร",
  MEMO_DELETED: "ลบเอกสาร",
  SIGNER_CREATED: "เพิ่มผู้ลงนาม",
  SIGNER_UPDATED: "แก้ไขผู้ลงนาม",
  SIGNER_DISABLED: "ปิดใช้งานผู้ลงนาม",
};

// Keep labels for existing records without offering retired actions as filters.
export const displayActionLabels: Record<string, string> = {
  ...actionLabels,
  USER_LOGIN: "เข้าสู่ระบบ",
  USER_LOGOUT: "ออกจากระบบ",
  MEMO_PRINT_REQUESTED: "ขอพิมพ์เอกสาร",
};

export const entityLabels: Record<string, string> = {
  MEMO: "เอกสาร Memo",
  USER: "บัญชีผู้ใช้",
  MEMO_SIGNER: "ผู้ลงนาม",
};

export const fieldLabels: Record<string, string> = {
  username: "ชื่อผู้ใช้",
  fullName: "ชื่อและนามสกุล",
  role: "สิทธิ์",
  isActive: "เปิดใช้งาน",
  name: "ชื่อผู้ลงนาม",
  position: "ตำแหน่ง",
  subject: "เรื่อง",
  recipient: "เสนอ",
  documentNumber: "เลขที่เอกสาร",
  status: "สถานะ",
  revision: "รุ่นเอกสาร",
  signerCount: "จำนวนผู้ลงนาม",
  deleted: "ลบแล้ว",
  bootstrap: "บัญชีเริ่มต้น",
};
