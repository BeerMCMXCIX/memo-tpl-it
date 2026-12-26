import type { CSSProperties, ReactNode } from "react";
import { type MemoContent, type MemoSignature } from "../types";
import { defaultMemoFont, fontStyle } from "../format";
import { columnPercent, fitColumns } from "../table-widths";
import { MemoPages } from "./memo-pages";
import { MemoPaperHeader, renderMemoSignatureRows } from "./memo-paper-parts";
import "../memo.css";

// React escapes text; only known elements/attributes are rendered (no raw HTML).
function ContentNode({ node }: { node: MemoContent }): ReactNode {
  const children = node.content?.map((child, index) => (
    <ContentNode key={index} node={child} />
  ));
  const attrs = node.attrs ?? {};
  const style: CSSProperties = {
    textAlign: attrs.textAlign as CSSProperties["textAlign"],
  };
  switch (node.type) {
    case "doc":
      return children;
    case "text": {
      let text: ReactNode = node.text;
      for (const mark of node.marks ?? []) {
        if (mark.type === "bold") text = <strong>{text}</strong>;
        if (mark.type === "italic") text = <em>{text}</em>;
        if (mark.type === "underline") text = <u>{text}</u>;
        if (mark.type === "strike") text = <s>{text}</s>;
        if (mark.type === "textStyle")
          text = (
            <span
              style={{
                fontSize: mark.attrs?.fontSize,
                fontFamily: fontStyle(mark.attrs?.fontFamily),
              }}
            >
              {text}
            </span>
          );
      }
      return text;
    }
    case "paragraph":
      return <p style={style}>{children?.length ? children : <br />}</p>;
    case "heading":
      return attrs.level === 1 ? (
        <h1 style={style}>{children}</h1>
      ) : attrs.level === 2 ? (
        <h2 style={style}>{children}</h2>
      ) : (
        <h3 style={style}>{children}</h3>
      );
    case "hardBreak":
      return <br />;
    case "horizontalRule":
      return <hr />;
    case "bulletList":
      return <ul>{children}</ul>;
    case "orderedList":
      return <ol start={attrs.start}>{children}</ol>;
    case "listItem":
      return <li>{children}</li>;
    case "blockquote":
      return <blockquote>{children}</blockquote>;
    case "image":
      // Match the editor's resizable node wrappers and inline dimensions.
      // The wrappers are atomic during fragmentation; handles are editor-only.
      return (
        <div data-resize-container="" data-node="image">
          <div data-resize-wrapper="">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={attrs.src}
              alt={attrs.alt ?? "รูปประกอบ Memo"}
              width={attrs.width ?? undefined}
              height={attrs.height ?? undefined}
              style={{
                width: attrs.width ?? undefined,
                height: attrs.height ?? undefined,
              }}
              data-align={attrs.textAlign ?? "center"}
              loading="eager"
            />
          </div>
        </div>
      );
    case "table": {
      // Use the same column boundaries as the editor, including merged headers.
      const columns =
        node.content?.[0]?.content?.flatMap((cell) => {
          const span = cell.attrs?.colspan ?? 1;
          const widths = cell.attrs?.colwidth as number[] | null | undefined;
          return Array.from(
            { length: span },
            (_, index) => widths?.[index] ?? 0,
          );
        }) ?? [];
      return (
        <div className="tableWrapper">
          <table>
            <colgroup>
              {fitColumns(columns).map((width, index) => (
                <col key={index} style={{ width: columnPercent(width) }} />
              ))}
            </colgroup>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    }
    case "tableRow":
      return (
        <tr
          style={{ height: attrs.rowHeight ?? undefined }}
          data-row-height={attrs.rowHeight ?? undefined}
        >
          {children}
        </tr>
      );
    case "tableCell":
    case "tableHeader": {
      const Cell = node.type === "tableHeader" ? "th" : "td";
      return (
        <Cell
          colSpan={attrs.colspan}
          rowSpan={attrs.rowspan}
          style={{
            textAlign: attrs.align,
            verticalAlign: attrs.verticalAlign ?? undefined,
          }}
        >
          {children}
        </Cell>
      );
    }
    default:
      return null;
  }
}

export function MemoDocument({
  memo,
}: {
  memo: {
    subject: string;
    recipient: string;
    documentNumber: string | null;
    issuedAt: Date | null;
    content: MemoContent;
    signatures: MemoSignature[];
    preparedByName: string;
  };
}) {
  const header = <MemoPaperHeader memo={memo} />;
  const signatures = renderMemoSignatureRows(
    memo.signatures,
    memo.preparedByName,
  );
  return (
    <MemoPages
      modern={defaultMemoFont(memo.content) === "Sarabun"}
      header={header}
      content={<ContentNode node={memo.content} />}
      signatures={signatures}
    />
  );
}
