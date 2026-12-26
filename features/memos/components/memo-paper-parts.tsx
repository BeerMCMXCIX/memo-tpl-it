import Image from "next/image";
import reportHeader from "@/public/images/report-header.png";
import {
  MEMO_FROM,
  MEMO_PURPOSE,
  formatMemoDate,
  type MemoSignature,
} from "../types";

export type MemoHeaderData = {
  subject: string;
  recipient: string;
  documentNumber: string | null;
  issuedAt: Date | null;
};

export function MemoPaperHeader({ memo }: { memo: MemoHeaderData }) {
  return (
    <>
      <Image
        src={reportHeader}
        alt="บริษัท ไทยพาร์เซิล โลจิสติกส์ จำกัด"
        className="memo-header-image"
        loading="eager"
      />
      <div className="memo-meta">
        <div>เพื่อ : {MEMO_PURPOSE}</div>
        <div>
          บันทึกเลขที่ : {memo.documentNumber ?? "ฉบับร่าง — ยังไม่ออกเลข"}
        </div>
        <div>เรื่อง : {memo.subject}</div>
        <div>
          วันที่ :{" "}
          {memo.issuedAt
            ? formatMemoDate(memo.issuedAt)
            : "กำหนดเมื่อออกเอกสาร"}
        </div>
        <div>เสนอ : {memo.recipient}</div>
        <div>จาก : {MEMO_FROM}</div>
      </div>
    </>
  );
}

// วัดช่องผู้ขออนุมัติรวมกับแถวแรก เพื่อให้ขึ้นหน้าใหม่พร้อมกัน
export function renderMemoSignatureRows(
  signatures: MemoSignature[],
  preparedByName: string,
) {
  const rowCount = Math.max(1, Math.ceil(signatures.length / 4));
  return Array.from({ length: rowCount }, (_, rowIndex) => (
    <section
      key={rowIndex}
      className="memo-signatures"
      aria-label={
        signatures.length ? `ผู้ลงนามแถว ${rowIndex + 1}` : "ผู้ขออนุมัติ"
      }
    >
      {rowIndex === 0 && (
        <div className="memo-requester">
          <p>ผู้ขออนุมัติ</p>
          <div className="memo-requester-line" aria-hidden="true" />
          <p>({preparedByName})</p>
        </div>
      )}
      {signatures
        .slice(rowIndex * 4, rowIndex * 4 + 4)
        .map((signature, index) => (
          <div key={index} className="memo-signature">
            <p>ความคิดเห็น</p>
            <p className="mt-2">☐ อนุมัติ　☐ ไม่อนุมัติ　☐ รับทราบ</p>
            <p
              aria-hidden="true"
              className="mt-4 overflow-hidden whitespace-nowrap leading-none"
            >
              {".".repeat(120)}
            </p>
            <p className="mt-3">ลายเซ็น ....................................</p>
            <p className="mt-2 text-center">
              ({signature.name || "................................"})
            </p>
            <p className="min-h-10 text-center">{signature.position}</p>
            <p className="mt-4">วันที่ ....................................</p>
          </div>
        ))}
    </section>
  ));
}
