import { render } from '@testing-library/react';
import Index, {
    getEmbeddedScriptSrc,
    getServerSideProps,
    WINDWARD_EMBEDDED_SCRIPT_ID,
    WINDWARD_EMBEDDED_CLASSNAME
} from '../pages/index';
import * as utils from '@/utils/utils';
import {mockEmbeddedAppCode} from "@/utils/mocks";

const DATA_TENANT_CODE_ATTR = 'data-tenant-code';

jest.mock('../utils/utils', () => ({
    getEmbeddedAppCodeResponse: jest.fn()
}));

describe('Index page', () => {
    beforeAll(() => {
        jest.spyOn(utils, 'getEmbeddedAppCodeResponse').mockResolvedValue(mockEmbeddedAppCode);
    });

    it('renders the embedded app code', async () => {
        const { container } = render(<Index code={mockEmbeddedAppCode} searchTerms={''} filters={''} />);

        const divElement = container.querySelector(`.${WINDWARD_EMBEDDED_CLASSNAME}`);
        expect(divElement).toBeInTheDocument();
        expect(divElement).toHaveAttribute(
            DATA_TENANT_CODE_ATTR,
            mockEmbeddedAppCode
        );

        setTimeout(() => {
            const scriptElement = container.querySelector(`script[data-id="${WINDWARD_EMBEDDED_SCRIPT_ID}"]`);
            expect(scriptElement).toBeInTheDocument();
            expect(scriptElement).toHaveAttribute(
                'src',
                `${process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_ORIGIN}/embed.min.js`
            );
        }, 0)
    });

    it('fetches the embedded app code', async () => {
        const { props } = await getServerSideProps();

        expect(props.code).toBe(mockEmbeddedAppCode);
    });

    describe('code metadata', () => {
        const envKeys = [
            'EMBEDDED_APP_DEMO_TENANT_ID',
            'EMBEDDED_APP_DEMO_USER_ID',
            'EMBEDDED_APP_DEMO_USER_EMAIL',
            'EMBEDDED_APP_DEMO_USER_NAME',
        ];

        afterEach(() => {
            envKeys.forEach(key => delete process.env[key]);
        });

        it.each([
            [
                'the demo defaults',
                {},
                {tenantId: 'tenantId_demo', userId: 'userId_demo', email: undefined, name: undefined},
            ],
            [
                'the configured end user',
                {
                    EMBEDDED_APP_DEMO_TENANT_ID: 'tenant-1',
                    EMBEDDED_APP_DEMO_USER_ID: 'user-1',
                    EMBEDDED_APP_DEMO_USER_EMAIL: 'user-1@example.com',
                    EMBEDDED_APP_DEMO_USER_NAME: 'User One',
                },
                {tenantId: 'tenant-1', userId: 'user-1', email: 'user-1@example.com', name: 'User One'},
            ],
        ])('sends %s', async (_, env, expectedMetadata) => {
            Object.assign(process.env, env);

            await getServerSideProps();

            expect(utils.getEmbeddedAppCodeResponse).toHaveBeenLastCalledWith(
                expect.objectContaining({metadata: expectedMetadata})
            );
        });
    });

    describe('embed script src', () => {
        const originalOrigin = process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_ORIGIN;

        beforeEach(() => {
            process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_ORIGIN = 'https://embed.example.com';
        });

        afterEach(() => {
            process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_ORIGIN = originalOrigin;
            delete process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_FILE;
        });

        it.each([
            ['the default file', undefined, '', 'https://embed.example.com/embed.min.js?'],
            ['the configured file', 'embed.js', '', 'https://embed.example.com/embed.js?'],
            ['the url params', undefined, 'filters=soon', 'https://embed.example.com/embed.min.js?filters=soon'],
        ])('uses %s', (_, file, urlParams, expectedSrc) => {
            if (file) {
                process.env.NEXT_PUBLIC_EMBEDDED_APP_SCRIPT_FILE = file;
            }

            expect(getEmbeddedScriptSrc(urlParams)).toBe(expectedSrc);
        });
    });
});
