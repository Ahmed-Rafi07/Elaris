import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';

describe('MarkdownRenderer Component', () => {
  it('renders headings (H1 to H4) correctly', () => {
    const markdown = `# Main Title\n## Secondary Section\n### Sub-heading\n#### Fine Print`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    expect(container.querySelector('h1')).not.toBeNull();
    expect(container.querySelector('h1')?.textContent).toBe('Main Title');

    expect(container.querySelector('h2')).not.toBeNull();
    expect(container.querySelector('h2')?.textContent).toBe('Secondary Section');

    expect(container.querySelector('h3')).not.toBeNull();
    expect(container.querySelector('h3')?.textContent).toBe('Sub-heading');

    expect(container.querySelector('h4')).not.toBeNull();
    expect(container.querySelector('h4')?.textContent).toBe('Fine Print');
  });

  it('renders inline bold, italic, and inline code formatting correctly', () => {
    const markdown = `This is **bold text** and *italicized thoughts* with \`const x = 42\` inline.`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const boldEl = container.querySelector('strong');
    expect(boldEl).not.toBeNull();
    expect(boldEl?.textContent).toBe('bold text');

    const italicEl = container.querySelector('em');
    expect(italicEl).not.toBeNull();
    expect(italicEl?.textContent).toBe('italicized thoughts');

    const codeEl = container.querySelector('code');
    expect(codeEl).not.toBeNull();
    expect(codeEl?.textContent).toBe('const x = 42');
  });

  it('renders bullet lists and numbered lists as proper ul/ol elements', () => {
    const markdown = `
- Bullet item one
- Bullet item two
- Bullet item three

1. First priority
2. Second priority
`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const ul = container.querySelector('ul');
    expect(ul).not.toBeNull();
    expect(ul?.querySelectorAll('li').length).toBe(3);
    expect(ul?.textContent).toContain('Bullet item one');

    const ol = container.querySelector('ol');
    expect(ol).not.toBeNull();
    expect(ol?.querySelectorAll('li').length).toBe(2);
    expect(ol?.textContent).toContain('First priority');
  });

  it('renders markdown tables with table, thead, tbody, th, and td', () => {
    const markdown = `
| Algorithm | Complexity | Status |
| :--- | :--- | :--- |
| Binary Search | O(log n) | Verified |
| QuickSort | O(n log n) | Tested |
`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const table = container.querySelector('table');
    expect(table).not.toBeNull();

    const headers = container.querySelectorAll('th');
    expect(headers.length).toBe(3);
    expect(headers[0].textContent).toBe('Algorithm');
    expect(headers[1].textContent).toBe('Complexity');

    const cells = container.querySelectorAll('td');
    expect(cells.length).toBe(6);
    expect(cells[0].textContent).toBe('Binary Search');
    expect(cells[1].textContent).toBe('O(log n)');
  });

  it('renders fenced code blocks with syntax highlighting and copy button', () => {
    const markdown = '```typescript\nfunction solve(): boolean {\n  return true;\n}\n```';
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const pre = container.querySelector('pre');
    expect(pre).not.toBeNull();
    expect(pre?.textContent).toContain('function');
    expect(pre?.textContent).toContain('return true;');

    // Header should contain language indicator
    expect(container.textContent).toContain('typescript');

    // Should contain copy button
    const copyBtn = container.querySelector('button');
    expect(copyBtn).not.toBeNull();
    expect(copyBtn?.textContent).toContain('Copy');
  });

  it('renders safe links with target="_blank" and blocks dangerous javascript: URIs', () => {
    const markdown = `[Safe Link](https://google.com) and [Dangerous](javascript:alert(1))`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const links = container.querySelectorAll('a');
    expect(links.length).toBe(2);

    expect(links[0].getAttribute('href')).toBe('https://google.com');
    expect(links[0].getAttribute('target')).toBe('_blank');
    expect(links[0].getAttribute('rel')).toContain('noopener');

    // Dangerous javascript: URI must be neutralized to '#'
    expect(links[1].getAttribute('href')).toBe('#');
  });

  it('renders blockquotes and horizontal rules', () => {
    const markdown = `> Focus on one high-leverage task at a time.\n\n---`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    const blockquote = container.querySelector('blockquote');
    expect(blockquote).not.toBeNull();
    expect(blockquote?.textContent).toContain('Focus on one high-leverage task');

    const hr = container.querySelector('hr');
    expect(hr).not.toBeNull();
  });

  it('does not execute raw HTML tags via dangerouslySetInnerHTML', () => {
    const markdown = `<script>window.pwned = true;</script><img src="x" onerror="alert(1)" />`;
    const { container } = render(<MarkdownRenderer content={markdown} />);

    // Script and image elements must NOT exist in the DOM
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();

    // Raw HTML should be safely escaped as plain text in a paragraph
    expect(container.textContent).toContain('<script>');
  });
});
