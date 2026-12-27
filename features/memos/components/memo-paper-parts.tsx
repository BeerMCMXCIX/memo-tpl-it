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

function fitField(index: number, field: string, lines: number) {
  const variable = `--memo-signature-${index}-${field}`;
  return {
    "data-signature-size": variable,
    "data-signature-lines": lines,
    style: { fontSize: `var(${variable}, 12px)` },
  };
}

function SignatureCard({
  signature,
  index,
}: {
  signature: MemoSignature;
  index: number;
}) {
  const position = signature.position.trim();
  const abbreviation = position.match(/\([A-Z][A-Z0-9.&/-]{1,14}\)$/)?.[0];
  const title = abbreviation ? position.slice(0, -abbreviation.length).trimEnd() : position;
  return (
    <div className="memo-signature" lang="th">
      <div>
        <p>ความคิดเห็น</p>
        <div className="memo-signature-options" {...fitField(index, "options", 1)}>
          <span>อนุมัติ</span>
          <span>ไม่อนุมัติ</span>
          <span>รับทราบ</span>
        </div>
        <div className="memo-signature-line" aria-hidden="true" />
        <p className="memo-signature-field">ลายเซ็น</p>
      </div>
      <p className="memo-signature-text" {...fitField(index, "name", 2)}>
        {signature.name ? `(${signature.name})` : <span className="memo-signature-blank" />}
      </p>
      <p className="memo-signature-text" {...fitField(index, "position", 3)}>
        {title}
        {abbreviation && <span className="block">{abbreviation}</span>}
      </p>
      <p className="memo-signature-field memo-signature-date">วันที่</p>
    </div>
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
          <SignatureCard
            key={index}
            index={rowIndex * 4 + index}
            signature={signature}
          />
        ))}
    </section>
  ));
}
