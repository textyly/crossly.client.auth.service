import type { Identity } from '../../src/repository/types.js';
import type { Attempt, IIdentityProvider } from '../../src/signin/types.js';

export class IdentityProviderMock implements IIdentityProvider {
    public unreachable = false;

    public async authorizeUrl(attempt: Attempt): Promise<string> {
        if (this.unreachable) {
            throw new Error('the provider cannot be reached');
        }

        return `https://provider.test/authorize?state=${attempt.state}`;
    }

    public async identify(query: string, attempt: Attempt): Promise<Identity> {
        const parameters = new URLSearchParams(query);
        if (parameters.get('state') !== attempt.state) {
            throw new Error('the state does not match');
        }
        const subject = parameters.get('code') as string;
        const email = `${subject}@example.test`;

        return { provider: 'google', subject, email };
    }
}
