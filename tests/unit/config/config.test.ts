import { expect } from 'chai';
import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import { settingNames } from '../../../src/config/consts.js';
import { loadConfig } from '../../../src/config/loadConfig.js';
import type { Environment } from '../../../src/config/types.js';
import { configEnvPath, envExamplePath, librarySettingPrefix, optionalSettings } from './consts.js';

describe('loadConfig', () => {
    const complete = settingsIn(envExamplePath);

    it('starts with the settings of .env.example, without Google', () => {
        const config = loadConfig(complete);

        expect(config.publicUrl.href).to.equal(`${complete.CROSSLY_PUBLIC_URL}/`);
        expect(config.google).to.equal(undefined);
    });

    it('turns Google sign-in on when both of its settings are given', () => {
        const env = { ...complete, GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' };

        const config = loadConfig(env);

        expect(config.google).to.deep.equal({ clientId: 'id', clientSecret: 'secret' });
    });

    it('refuses only one of the two Google settings', () => {
        const env = { ...complete, GOOGLE_CLIENT_ID: 'id' };

        const load = () => loadConfig(env);

        expect(load).to.throw('Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither');
    });

    it('refuses to start when nothing is set, naming every missing setting', () => {
        const nothing: Environment = {};
        const names = settingNames.join(', ');

        const load = () => loadConfig(nothing);

        expect(load).to.throw(`Missing environment variables: ${names}.`);
    });

    it('names only what is missing', () => {
        const env = { ...complete, CROSSLY_PUBLIC_URL: undefined };

        const load = () => loadConfig(env);

        expect(load).to.throw('Missing environment variables: CROSSLY_PUBLIC_URL.');
    });

    it('treats an empty value as missing', () => {
        const env = { ...complete, DATABASE_URL: '' };

        const load = () => loadConfig(env);

        expect(load).to.throw('Missing environment variables: DATABASE_URL.');
    });

    it('rejects a public address that is not a web address without a path', () => {
        const withPath = { ...complete, CROSSLY_PUBLIC_URL: 'https://crossly.test/app' };
        const notWeb = { ...complete, CROSSLY_PUBLIC_URL: 'ftp://crossly.test' };
        const nonsense = { ...complete, CROSSLY_PUBLIC_URL: 'crossly' };

        for (const env of [withPath, notWeb, nonsense]) {
            expect(() => loadConfig(env)).to.throw('CROSSLY_PUBLIC_URL must be an http or https address');
        }
    });

    it('rejects a port or a timeout that is not a sensible whole number', () => {
        const port = { ...complete, PORT: '70000' };
        const timeout = { ...complete, DATABASE_QUERY_TIMEOUT_MS: '1.5' };

        expect(() => loadConfig(port)).to.throw('PORT must be a whole number');
        expect(() => loadConfig(timeout)).to.throw('DATABASE_QUERY_TIMEOUT_MS must be a whole number');
    });
});

describe('setting names', () => {
    it('.env.example lists exactly the settings the code reads', () => {
        const settings = settingsIn(envExamplePath);
        const listed = Object.keys(settings).filter(isOwnSetting).sort();
        const read = [...settingNames, ...optionalSettings].sort();

        expect(listed).to.deep.equal(read);
    });

    it('deploy/config.env lacks only the database address', () => {
        const production = settingsIn(configEnvPath);
        const env = { ...production, DATABASE_URL: 'postgres://app:pw@db:5432/auth' };

        const load = () => loadConfig(env);

        expect(load).not.to.throw();
        expect(Object.keys(production).filter(isOwnSetting)).not.to.include('DATABASE_URL');
    });
});

function settingsIn(file: string): Environment {
    const text = readFileSync(file, 'utf8');
    return parseEnv(text);
}

function isOwnSetting(name: string): boolean {
    return !name.startsWith(librarySettingPrefix);
}
