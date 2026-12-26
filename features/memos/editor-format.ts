import { Extension, type GlobalAttributes } from "@tiptap/react";
import {
  fontStyle,
  MAX_ROW_HEIGHT,
  MIN_ROW_HEIGHT,
  VERTICAL_ALIGNMENTS,
} from "./format";
import { rowResizePlugin } from "./row-resize";

export const MemoFormatting = Extension.create({
  name: "memoFormatting",
  addGlobalAttributes(): GlobalAttributes {
    return [
      {
        types: ["doc"],
        attributes: {
          memoLayout: { default: null, rendered: false, parseHTML: () => null },
        },
      },
      {
        types: ["textStyle"],
        attributes: {
          fontFamily: {
            default: null,
            parseHTML: (element) => {
              const name = element.getAttribute("data-memo-font");
              return fontStyle(name) ? name : null;
            },
            renderHTML: ({ fontFamily }) => {
              const family = fontStyle(fontFamily);
              return family
                ? {
                    "data-memo-font": fontFamily,
                    style: `font-family: ${family}`,
                  }
                : {};
            },
          },
        },
      },
      {
        types: ["tableRow"],
        attributes: {
          rowHeight: {
            default: null,
            parseHTML: (element) => {
              const height = Number(element.getAttribute("data-row-height"));
              return Number.isInteger(height) &&
                height >= MIN_ROW_HEIGHT &&
                height <= MAX_ROW_HEIGHT
                ? height
                : null;
            },
            renderHTML: ({ rowHeight }) =>
              rowHeight
                ? {
                    "data-row-height": rowHeight,
                    style: `height: ${rowHeight}px`,
                  }
                : {},
          },
        },
      },
      {
        types: ["tableCell", "tableHeader"],
        attributes: {
          verticalAlign: {
            default: null,
            parseHTML: (element) =>
              VERTICAL_ALIGNMENTS.find(
                (value) => value === element.style.verticalAlign,
              ) ?? null,
            renderHTML: ({ verticalAlign }) =>
              verticalAlign
                ? { style: `vertical-align: ${verticalAlign}` }
                : {},
          },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    return [rowResizePlugin()];
  },
});
