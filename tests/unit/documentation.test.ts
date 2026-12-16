import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { externalLink, markdownLink, skippedFolders } from './consts.js';

describe('documentation', () => {
    it('every local link in a Markdown file points to something that exists', () => {
        const files = markdownFiles('.');

        const broken = files.flatMap(brokenLinks);

        const nothing: string[] = [];
        expect(files).to.include('README.md');
        expect(broken).to.deep.equal(nothing);
    });
});

function markdownFiles(directory: string): string[] {
    const options = { withFileTypes: true } as const;
    const entries = readdirSync(directory, options);

    return entries.flatMap((entry) => {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) {
            return skippedFolders.has(entry.name) ? [] : markdownFiles(path);
        }
        return entry.name.endsWith('.md') ? [path] : [];
    });
}

function brokenLinks(file: string): string[] {
    const folder = dirname(file);
    const missing = localLinks(file).filter((link) => {
        const target = join(folder, link);
        return !existsSync(target);
    });

    return missing.map((link) => `${file} -> ${link}`);
}

function localLinks(file: string): string[] {
    const text = readFileSync(file, 'utf8');
    const matches = text.matchAll(markdownLink);
    const links = Array.from(matches, (match) => match[1]);
    const local = links.filter((link) => !externalLink.test(link));

    return local.map((link) => link.split('#')[0]);
}
