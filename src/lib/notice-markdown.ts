/**
 * 공지 본문 Markdown을 화면에 그리기 전에 바로잡는 처리.
 *
 * 크롤러가 HTML에서 옮긴 본문에는 표준 Markdown이 굵게로 인정하지 않는 `**`가 섞여 있다.
 * (`●** 주요내용**`처럼 별표 안쪽에 공백이 있거나, `**나.**2026`처럼 글자가 바로 붙는 경우)
 * 그대로 두면 별표가 글자로 보인다.
 */

interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
  position?: { start: { offset?: number }; end: { offset?: number } };
}

// 명단에서 번호를 가린 별표. `***2***003`을 그대로 두면 굵은 글씨로 읽혀 `2003`만 남는다.
const MASKED_NUMBER = /(?<![\d*\\])[\d*]*\d\*{3,}\d[\d*]*/g;

// 이미지 설명이나 링크 문구에 줄바꿈이 있으면 여는 괄호가 `\[`로 이스케이프된 채 들어온다.
const ESCAPED_LINK = /(!?)\\\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g;

/** Markdown으로 읽기 전에 원문 문자열에서 고쳐야 하는 것만 고친다. */
export function prepareNoticeMarkdown(content: string): string {
  return content
    .replace(ESCAPED_LINK, (_, bang: string, label: string, url: string) => {
      const text = label.replace(/[\[\\\s]+/g, " ").trim();
      return `${bang}[${text || (bang ? "" : url)}](${url})`;
    })
    .replace(MASKED_NUMBER, (masked) => masked.replace(/\*/g, "\\*"));
}

/**
 * 텍스트에 남은 `**`의 위치를 찾는다.
 *
 * 이스케이프된 별표(`\*\*`)는 본문에 실제로 적힌 글자다. 이름·번호를 가린 `김**`, `2025****15`나
 * 각주 표시가 여기 해당하므로 건드리지 않는다.
 */
function findBoldMarks(node: MarkdownNode, source: string): number[] {
  const value = node.value ?? "";
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (!value.includes("**") || start === undefined || end === undefined) {
    return [];
  }

  const raw = source.slice(start, end);
  const escaped = [...raw.matchAll(/(\\*)\*/g)].map((match) => match[1].length % 2 === 1);
  const runs = [...value.matchAll(/\*+/g)];
  if (escaped.length !== runs.reduce((sum, run) => sum + run[0].length, 0)) {
    return [];
  }

  const marks: number[] = [];
  let seen = 0;
  for (const run of runs) {
    const isEscaped = escaped.slice(seen, seen + run[0].length).some(Boolean);
    seen += run[0].length;
    const before = value[run.index - 1] ?? "";
    const after = value[run.index + 2] ?? "";
    const betweenDigits = /\d/.test(before) && /\d/.test(after);
    if (run[0].length === 2 && !isEscaped && !betweenDigits) {
      marks.push(run.index);
    }
  }
  return marks;
}

function repairBold(parent: MarkdownNode, source: string): void {
  if (!parent.children) {
    return;
  }
  parent.children.forEach((child) => repairBold(child, source));

  // null은 굵게 표시가 시작되거나 끝나는 자리.
  const parts: (MarkdownNode | null)[] = [];
  for (const child of parent.children) {
    const marks = child.type === "text" ? findBoldMarks(child, source) : [];
    if (marks.length === 0) {
      parts.push(child);
      continue;
    }
    const value = child.value ?? "";
    let from = 0;
    for (const mark of [...marks, value.length]) {
      if (mark > from) {
        parts.push({ type: "text", value: value.slice(from, mark) });
      }
      if (mark < value.length) {
        parts.push(null);
      }
      from = mark + 2;
    }
  }
  if (!parts.includes(null)) {
    return;
  }

  // 짝이 맞으면 굵게 묶고, 짝이 없는 표시는 지운다.
  const result: MarkdownNode[] = [];
  let openedAt = -1;
  for (const part of parts) {
    if (part) {
      result.push(part);
    } else if (openedAt < 0) {
      openedAt = result.length;
    } else {
      const children = result.splice(openedAt);
      if (children.length > 0) {
        result.push({ type: "strong", children });
      }
      openedAt = -1;
    }
  }
  parent.children = result;
}

/** 굵게로 인식되지 못하고 남은 `**`를 굵은 글씨로 바꾸는 remark 플러그인. */
export function remarkRepairBold() {
  return (tree: unknown, file: unknown) => {
    repairBold(tree as MarkdownNode, String(file));
  };
}
