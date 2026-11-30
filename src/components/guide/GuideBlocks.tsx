import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Block } from "@/content/guides";
import CodeBlock from "./CodeBlock";
import styles from "./GuideBlocks.module.css";

/** Turns `code` and **bold** in guide text into real tags. */
const rich = (text: string) =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <b key={i}>{part.slice(2, -2)}</b>;
    return part;
  });

// guide pages are static, so these files are only read at build time
const readContent = (file: string) =>
  readFileSync(join(process.cwd(), "src/content", file), "utf8").replace(/\r\n/g, "\n");

function GuideBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "text":
      return <p>{rich(block.text)}</p>;
    case "heading":
      return <h3>{block.text}</h3>;
    case "note":
      return <div className={styles.note}>{rich(block.text)}</div>;
    case "code":
      return <CodeBlock label={block.label} code={block.code} />;
    case "link":
      return (
        <p>
          <a className="button" href={block.href} target="_blank" rel="noopener noreferrer">
            {block.label} ↗
          </a>
        </p>
      );
    case "file":
      return <CodeBlock label={block.label} code={readContent(block.file)} />;
    case "list": {
      const items = block.items.map((item) => <li key={item}>{rich(item)}</li>);
      return block.ordered ? <ol start={block.start}>{items}</ol> : <ul>{items}</ul>;
    }
    case "flow":
      return (
        <ol className={styles.flow}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div className={styles.table} tabIndex={0}>
          <table>
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i}>{rich(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** The longer parts of a guide: text, lists, tables, notes and code. */
export default function GuideBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className={styles.blocks}>
      {blocks.map((block, i) => (
        <GuideBlock key={i} block={block} />
      ))}
    </div>
  );
}
