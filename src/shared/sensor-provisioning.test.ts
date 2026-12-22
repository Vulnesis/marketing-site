import { describe, expect, it } from 'vitest'
import {
    byodCommands, byPriority, canManageSensors, sensorWritesLocked, cloudInitUserData, CREDENTIAL_MODE_HELP, DEFAULT_CONFIG, draftWarnings, emailDomain,
    enrolledByText, INSTALL_SCRIPT_URL, isEd25519Key, isGoDuration, isListenAddress, KEY_PLACEHOLDER, keyFileName,
    matchSummary, MDM_KEY_PATH, MDM_PROVIDERS, mdmCommand, mdmDocsUrl, mdmShellScript, newestKey, parseDevices,
    parseKeyGrant, parseMdmIntegrations, parseProfiles, parseUninstallCode, profileDraft, profileMatches,
    PROTECTION_HELP, providerDeploySnippet, resolveProfile, shellWord, splitList, tamperView, validateDraft,
    type ProvisioningProfile,
} from './sensor-provisioning'

const profile = (over: Partial<ProvisioningProfile>): ProvisioningProfile => ({
    uuid: 'p1',
    name: 'Laptops',
    description: '',
    enabled: true,
    priority: 100,
    match: { emails: [], domains: [], mdmIntegrations: [] },
    credentialMode: 'device-key',
    config: { ...DEFAULT_CONFIG },
    createdBy: '',
    createdAt: 1,
    updatedAt: 1,
    devices: 0,
    ...over,
})

describe('the match rule', () => {
    it('matches an exact email without regard to case', () => {
        const p = profile({ match: { emails: ['Alice@Example.com'], domains: [], mdmIntegrations: [] } })

        expect(profileMatches(p, { email: 'alice@example.COM' })).toBe(true)
        expect(profileMatches(p, { email: 'bob@example.com' })).toBe(false)
    })

    it('matches the domain after the last @, and * matches everyone', () => {
        const p = profile({ match: { emails: [], domains: ['example.com'], mdmIntegrations: [] } })

        expect(profileMatches(p, { email: 'x@EXAMPLE.com' })).toBe(true)
        expect(profileMatches(p, { email: 'x@sub.example.com' })).toBe(false)
        expect(profileMatches(profile({ match: { emails: [], domains: ['*'], mdmIntegrations: [] } }), { email: 'any@where.io' })).toBe(true)
        expect(emailDomain('a@b@Corp.io')).toBe('corp.io')
    })

    it('matches an MDM device only by its integration', () => {
        const p = profile({ match: { emails: [], domains: ['*'], mdmIntegrations: ['m1'] } })

        expect(profileMatches(p, { mdmIntegration: 'm1' })).toBe(true)
        expect(profileMatches(p, { mdmIntegration: 'm2' })).toBe(false)
    })

    it('never matches a disabled profile', () => {
        expect(profileMatches(profile({ enabled: false, match: { emails: [], domains: ['*'], mdmIntegrations: [] } }), { email: 'a@b.io' })).toBe(false)
    })

    it('picks the highest priority enabled match, older first on a tie', () => {
        const everyone = { emails: [], domains: ['*'], mdmIntegrations: [] }

        const list = [
            profile({ uuid: 'low', priority: 10, match: everyone }),
            profile({ uuid: 'off', priority: 900, enabled: false, match: everyone }),
            profile({ uuid: 'newer', priority: 50, createdAt: 9, match: everyone }),
            profile({ uuid: 'older', priority: 50, createdAt: 2, match: everyone }),
        ]

        expect(resolveProfile(list, { email: 'a@b.io' })?.uuid).toBe('older')
        expect(byPriority(list).map(p => p.uuid)).toEqual(['off', 'older', 'newer', 'low'])
        expect(resolveProfile([], { email: 'a@b.io' })).toBeNull()
    })
})

describe('matchSummary', () => {
    it('says who in words', () => {
        expect(matchSummary({ emails: ['a@b.io'], domains: [], mdmIntegrations: [] })).toBe('a@b.io')
        expect(matchSummary({ emails: ['a@b.io', 'c@b.io'], domains: ['b.io'], mdmIntegrations: ['m1'] }, { m1: 'Intune (Linux)' }))
            .toBe('2 people; anyone at b.io; devices from Intune (Linux)')
        expect(matchSummary({ emails: [], domains: ['a.io', 'b.io', 'c.io', 'd.io'], mdmIntegrations: [] })).toBe('Anyone at a.io or b.io and 2 more')
        expect(matchSummary({ emails: ['x@y.io'], domains: ['*'], mdmIntegrations: [] })).toBe('Everyone in the organisation')
        expect(matchSummary({ emails: [], domains: [], mdmIntegrations: ['gone'] })).toBe('Devices from a retired integration')
        expect(matchSummary({ emails: [], domains: [], mdmIntegrations: [] })).toBe('Matches no one yet')
    })
})

describe('the editor', () => {
    it('round-trips a profile through a draft', () => {
        const p = profile({
            match: { emails: ['a@b.io'], domains: ['b.io'], mdmIntegrations: ['m1'] },
            config: { ...DEFAULT_CONFIG, feeds: ['https://vulnes.is/feeds/o/f', 'catalog:vx-npm-dns', 'org:f1'], forward: ['siem'] },
        })

        const { body, errors } = validateDraft(profileDraft(p))

        expect(errors).toEqual({})
        expect(body?.match).toEqual(p.match)
        expect(body?.config).toEqual(p.config)
        expect(body?.priority).toBe(100)
    })

    it('keeps self-update on unless a person turns it off, and only writes it when off', () => {
        expect(profileDraft(null).autoUpdate).toBe(true)

        const on = validateDraft({ ...profileDraft(null), name: 'x' }).body

        expect(on?.config).not.toHaveProperty('autoUpdate')

        const off = validateDraft({ ...profileDraft(null), name: 'x', autoUpdate: false }).body

        expect(off?.config.autoUpdate).toBe(false)

        const pinned = profile({ config: { ...DEFAULT_CONFIG, autoUpdate: false } })

        expect(profileDraft(pinned).autoUpdate).toBe(false)
        expect(validateDraft(profileDraft(pinned)).body?.config.autoUpdate).toBe(false)
        expect(parseProfiles({ profiles: [{ ...pinned, config: { ...pinned.config } }] })[0]?.config.autoUpdate).toBe(false)
        expect(parseProfiles({ profiles: [{ ...pinned, config: { ...DEFAULT_CONFIG } }] })[0]?.config).not.toHaveProperty('autoUpdate')
    })

    it('takes an https update mirror, refuses anything else, and writes it only when set', () => {
        expect(profileDraft(null).updateBaseUrl).toBe('')
        expect(validateDraft({ ...profileDraft(null), name: 'x' }).body?.config).not.toHaveProperty('updateBaseUrl')
        expect(validateDraft({ ...profileDraft(null), name: 'x', updateBaseUrl: 'https://m.example.com/cli/' }).body?.config.updateBaseUrl)
            .toBe('https://m.example.com/cli')
        for (const bad of ['http://m.example.com/cli', 'https://u:p@m.example.com/cli', 'not a url']) {
            expect(validateDraft({ ...profileDraft(null), name: 'x', updateBaseUrl: bad }).errors.updateBaseUrl).toBeTruthy()
        }
        const mirrored = profile({ config: { ...DEFAULT_CONFIG, updateBaseUrl: 'https://m.example.com/cli' } })

        expect(profileDraft(mirrored).updateBaseUrl).toBe('https://m.example.com/cli')
        expect(parseProfiles({ profiles: [{ ...mirrored, config: { ...mirrored.config } }] })[0]?.config.updateBaseUrl).toBe('https://m.example.com/cli')
    })

    it('holds a sensor on its major version unless a person allows the next, and only writes it when on', () => {
        expect(profileDraft(null).allowMajorUpdate).toBe(false)
        expect(validateDraft({ ...profileDraft(null), name: 'x' }).body?.config).not.toHaveProperty('allowMajorUpdate')

        const on = validateDraft({ ...profileDraft(null), name: 'x', allowMajorUpdate: true }).body

        expect(on?.config.allowMajorUpdate).toBe(true)

        const allowed = profile({ config: { ...DEFAULT_CONFIG, allowMajorUpdate: true } })

        expect(profileDraft(allowed).allowMajorUpdate).toBe(true)
        expect(parseProfiles({ profiles: [{ ...allowed, config: { ...allowed.config } }] })[0]?.config.allowMajorUpdate).toBe(true)
        expect(parseProfiles({ profiles: [{ ...allowed, config: { ...DEFAULT_CONFIG } }] })[0]?.config).not.toHaveProperty('allowMajorUpdate')
    })

    it('starts a new profile on the defaults', () => {
        const d = profileDraft(null)

        expect(d).toMatchObject({ enabled: true, priority: '100', credentialMode: 'device-key', protection: 'hardened', heartbeatAlertMinutes: '15' })
    })

    it('names the field that is wrong', () => {
        const d = {
            ...profileDraft(null),
            name: ' ',
            priority: '100001',
            emails: 'not-an-email',
            domains: 'Example.com\nbad domain',
            hold: '15 minutes',
            inventoryEvery: '6h',
            feeds: ['https://insecure.example/feed'],
            feedKey: 'short',
            egressListen: '127.0.0.1:99999',
            heartbeatAlertMinutes: '0',
        }

        const { body, errors } = validateDraft(d)

        expect(body).toBeNull()
        expect(Object.keys(errors).sort()).toEqual(['domains', 'egressListen', 'emails', 'feedKey', 'feeds', 'heartbeatAlertMinutes', 'hold', 'name', 'priority'])
        expect(errors.domains).toContain('bad domain')
    })

    it('holds the contract limits', () => {
        const many = (n: number, f: (i: number) => string): string => Array.from({ length: n }, (_, i) => f(i)).join('\n')

        const r = validateDraft({
            ...profileDraft(null),
            name: 'x',
            emails: many(201, i => `u${i}@b.io`),
            domains: many(51, i => `d${i}.io`),
            feeds: Array.from({ length: 101 }, (_, i) => `catalog:f${i}`),
            heartbeatAlertMinutes: '10081',
        })

        expect(r.body).toBeNull()
        expect(Object.keys(r.errors).sort()).toEqual(['domains', 'emails', 'feeds', 'heartbeatAlertMinutes'])
        expect(validateDraft({ ...profileDraft(null), name: 'x', heartbeatAlertMinutes: '10080' }).body).not.toBeNull()
        expect(validateDraft({ ...profileDraft(null), name: 'x', feeds: Array.from({ length: 100 }, (_, i) => `catalog:f${i}`) }).body?.config.feeds).toHaveLength(100)
    })

    it('takes a domain written with its @, as the site does', () => {
        const r = validateDraft({ ...profileDraft(null), name: 'x', domains: '@Example.com' })

        expect(r.body?.match.domains).toEqual(['example.com'])
    })

    it('reads lists one per line or comma, without blanks or repeats', () => {
        expect(splitList('a@b.io, c@d.io\n\n a@b.io ')).toEqual(['a@b.io', 'c@d.io'])
    })

    it('checks durations, listen addresses and keys the way the sensor reads them', () => {
        expect(['15m', '1h30m', '0', '1.5h', '300ms'].every(isGoDuration)).toBe(true)
        expect(['', '15', '15 m', 'm'].some(isGoDuration)).toBe(false)
        expect(['127.0.0.1:3128', ':53', '[::1]:53', 'localhost:8080'].every(isListenAddress)).toBe(true)
        expect(['127.0.0.1', '127.0.0.1:0', 'a:b'].some(isListenAddress)).toBe(false)
        expect(isEd25519Key('MCowBQYDK2VwAyEAGb9ECWmEzf6FQbrBZ9w7lshQhqo=')).toBe(true)
        expect(isEd25519Key('abc')).toBe(false)
    })

    it('warns about a save that will not do what it says', () => {
        const userKeyMdm = draftWarnings({ ...profileDraft(null), credentialMode: 'user-key', mdmIntegrations: ['m1'], feeds: ['catalog:x'] })

        expect(userKeyMdm).toHaveLength(1)
        expect(userKeyMdm[0]).toContain('refuses MDM enrolls')
        expect(draftWarnings({ ...profileDraft(null), protection: 'locked', allowUserStop: true, feeds: ['catalog:x'] })[0]).toContain('never stops')
        expect(draftWarnings(profileDraft(null))).toContain('With no feed the sensor has no rules to run until you add one.')
    })

    it('explains every credential mode and protection level in one line', () => {
        for (const text of [...Object.values(CREDENTIAL_MODE_HELP), ...Object.values(PROTECTION_HELP)]) {
            expect(text.length).toBeGreaterThan(20)
            expect(text).not.toMatch(/[\u2013\u2014]/)
        }
    })
})

describe('install commands', () => {
    const target = { integrationUuid: 'm-1', kid: 'k1', profileUuid: 'p-1' }

    it('signs in, then enrolls under the profile', () => {
        expect(byodCommands('p-1')).toBe([
            'vulnesis auth login --store home',
            `curl -fsSL ${INSTALL_SCRIPT_URL} | sudo sh -s -- --enroll --from-cli-login --profile p-1`,
        ].join('\n'))
    })

    it('reads the sensor installer from the CLI repo, not the CLI installer', () => {
        expect(INSTALL_SCRIPT_URL).toBe('https://raw.githubusercontent.com/Vulnesis/cli/main/deploy/sensor/install.sh')
    })

    it('enrolls an MDM device with the key, integration and kid', () => {
        expect(mdmCommand(target)).toBe(`curl -fsSL ${INSTALL_SCRIPT_URL} | sudo sh -s -- --enroll --mdm-key ${MDM_KEY_PATH} --integration m-1 --kid k1 --profile p-1`)
        expect(mdmCommand({ integrationUuid: 'm-1', kid: 'k1' }, false)).not.toContain('--profile')
        expect(mdmCommand({ integrationUuid: 'm-1', kid: 'k1' }, false)).not.toContain('sudo')
    })

    it('quotes a value the shell would split', () => {
        expect(shellWord('k1')).toBe('k1')
        expect(shellWord(`a b'; rm -rf /`)).toBe(`'a b'\\''; rm -rf /'`)
    })

    it('writes the key 0600 before enrolling, in the shell script and in cloud-init', () => {
        const script = mdmShellScript(target, 'SEED')

        expect(script.indexOf(`cat > ${MDM_KEY_PATH}`)).toBeLessThan(script.indexOf('--enroll'))
        expect(script).toContain(`chmod 0600 ${MDM_KEY_PATH}`)
        expect(script).toContain('\nSEED\n')
        expect(mdmShellScript(target)).toContain(KEY_PLACEHOLDER)

        const ci = cloudInitUserData(target)

        expect(ci.startsWith('#cloud-config\n')).toBe(true)
        expect(ci).toContain(`permissions: '0600'`)
        expect(ci).toContain('--integration m-1 --kid k1')
        expect(ci).not.toContain('sudo')
    })

    it('gives configuration management an Ansible play and every other provider the script', () => {
        expect(providerDeploySnippet('config-management', target).language).toBe('yaml')
        expect(providerDeploySnippet('config-management', target).text).toContain('no_log: true')
        expect(providerDeploySnippet('intune', target, 'SEED').text).toContain('from Microsoft Intune')
    })
})

describe('device management providers', () => {
    it('ships the Linux ones now and holds the rest for the macOS and Windows sensors', () => {
        expect(MDM_PROVIDERS.filter(p => p.live).map(p => p.slug)).toEqual(['intune', 'jumpcloud', 'fleet', 'workspace-one', 'config-management'])
        expect(MDM_PROVIDERS.filter(p => !p.live).map(p => p.slug)).toEqual(['jamf', 'kandji', 'mosyle', 'google-endpoint'])
        expect(MDM_PROVIDERS.filter(p => p.live).every(p => p.deliver.length > 0)).toBe(true)
        expect(mdmDocsUrl('intune')).toBe('https://docs.vulnes.is/virtual-patching/sensor/mdm/#intune')
    })

    it('deploys with the newest key and downloads it under its kid', () => {
        expect(newestKey({ keys: [{ kid: 'k1', publicKey: '', createdAt: 1, retiredAt: 0 }, { kid: 'k2', publicKey: '', createdAt: 5, retiredAt: 0 }] })?.kid).toBe('k2')
        expect(newestKey({ keys: [{ kid: 'k1', publicKey: '', createdAt: 1, retiredAt: 0 }, { kid: 'k2', publicKey: '', createdAt: 5, retiredAt: 9 }] })?.kid).toBe('k1')
        expect(newestKey({ keys: [] })).toBeNull()
        expect(keyFileName('k2')).toBe('vulnetix-mdm-k2.key')
        expect(keyFileName('../x')).toBe('vulnetix-mdm-.._x.key')
    })
})

describe('tamperView', () => {
    it('is words and a tone, and nothing for a sensor that reports none', () => {
        expect(tamperView('ok')).toMatchObject({ label: 'Running', tone: 'ok' })
        expect(tamperView('stopped', 'signal')).toEqual({ label: 'Stopped', tone: 'warn', means: 'The sensor said it was stopping: signal.' })
        expect(tamperView('silent')?.tone).toBe('err')
        expect(tamperView('revoked')?.label).toBe('Revoked')
        expect(tamperView(undefined)).toBeNull()
        expect(tamperView('weird')).toBeNull()
    })
})

describe('parsing', () => {
    it('reads profiles and fills a config the site left short', () => {
        const out = parseProfiles({ profiles: [
            { uuid: 'p1', name: 'A', priority: 5, credentialMode: 'bogus', match: { emails: ['a@b.io', 3] }, config: { mode: 'chaos', protection: 'locked' }, devices: 2 },
            { name: 'no uuid' },
        ] })

        expect(out).toHaveLength(1)
        expect(out[0]).toMatchObject({ credentialMode: 'device-key', devices: 2, enabled: true })
        expect(out[0]!.match).toEqual({ emails: ['a@b.io'], domains: [], mdmIntegrations: [] })
        expect(out[0]!.config).toMatchObject({ mode: 'monitor', protection: 'locked', heartbeatAlertMinutes: 15 })
    })

    it('reads devices, and a revoked one is revoked whatever its tamper state says', () => {
        const out = parseDevices({ devices: [
            { uuid: 'd1', hostname: 'h', tamperState: 'ok', revokedAt: 9 },
            { uuid: 'd2', tamperState: 'silent', enrolledBy: '', mdmDeviceId: 'SN1' },
        ] })

        expect(out.map(d => d.tamperState)).toEqual(['revoked', 'silent'])
        expect(enrolledByText(out[1]!)).toBe('MDM device SN1')
        expect(enrolledByText({ enrolledBy: 'a@b.io', mdmDeviceId: '' })).toBe('a@b.io')
    })

    it('reads MDM integrations, codes and key grants', () => {
        expect(parseMdmIntegrations({ integrations: [{ uuid: 'm1', provider: 'intune', name: 'I', keys: [{ kid: 'k1', publicKey: 'x', createdAt: 1 }, { publicKey: 'y' }] }] })[0]!.keys)
            .toEqual([{ kid: 'k1', publicKey: 'x', createdAt: 1, retiredAt: 0 }])
        expect(parseUninstallCode({ code: 'ABC', expiresAt: 5 })).toEqual({ code: 'ABC', expiresAt: 5 })
        expect(parseUninstallCode({})).toBeNull()
        expect(parseKeyGrant({ kid: 'k2', privateKey: 'seed' })).toEqual({ integration: null, kid: 'k2', privateKey: 'seed' })
    })
})

describe('who may change sensors', () => {
    it('lets an owner or a remaining admin manage, and nobody else', () => {
        expect(canManageSensors('owner')).toBe(true)
        expect(canManageSensors('admin')).toBe(true)
        expect(canManageSensors('member')).toBe(false)
        expect(canManageSensors(null)).toBe(false)
    })

    it('locks the controls only for a role it read, never for one it could not', () => {
        expect(sensorWritesLocked('member')).toBe(true)
        expect(sensorWritesLocked('owner')).toBe(false)
        expect(sensorWritesLocked(null)).toBe(false)
        expect(sensorWritesLocked(undefined)).toBe(false)
        expect(sensorWritesLocked('')).toBe(false)
    })
})
