import { expect } from 'chai';
import { sampleConfig } from './consts.js';
import { logConfig } from '../../../src/config/logConfig.js';

describe('logConfig', () => {
    it('prints the settings without the database password or the Google secret', () => {
        const line = logged('postgres://app:othersecret@db:5432/auth');

        expect(line).to.include('postgres://app:***@db:5432/auth');
        expect(line).to.include('client-id');
        expect(line).not.to.include('secret@');
        expect(line).not.to.include('topsecret');
        expect(line).not.to.include('othersecret');
    });

    it('hides the whole database address when it cannot be read', () => {
        const line = logged('host=db password=othersecret');

        expect(line).to.include('"url":"***"');
        expect(line).not.to.include('othersecret');
    });
});

function logged(databaseUrl: string): string {
    const db = { ...sampleConfig.db, url: databaseUrl };
    const config = { ...sampleConfig, db };
    const lines: string[] = [];
    const originalLog = console.log;
    console.log = (line: string) => lines.push(line);
    try {
        logConfig(config);
    } finally {
        console.log = originalLog;
    }

    return lines.join('\n');
}
