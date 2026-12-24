// Facts: key/value pairs a profile declares about the environment its agent works
// in (the AWS role it assumes, the Terraform directory, the repository). The model
// is shown them as data, and a well-known key is also read by the tool it names, so
// a worker's AWS calls run as the declared role without ever asking for credentials.
//
// This mirrors Belai's internal/factspec: the same limits, the same key shape, the
// same refusal of a key that names a secret, and the same value shape for each
// well-known key. The host validates again, strictly, when the profile is installed.
import type { BuilderCheck, Json } from './useBelaiAgentBuilder'

/** One fact as the builder edits it: a key and one or more single-line values. */
export interface FactDraft {
    key: string
    values: string[]
}

export const FACTS_MAX_KEYS = 64
export const FACT_MAX_VALUES = 32
export const FACT_MAX_VALUE_CHARS = 512

const KEY_SHAPE = /^[a-z][a-z0-9_]{0,63}$/
const FAMILY_NAME = /^[a-z_][a-z0-9_]{0,63}$/
const SECRET_SUFFIXES = ['_secret', '_token', '_password', '_passphrase', '_api_key', '_credentials']
const ACCESS_KEY_ID = /(AKIA|ASIA)[A-Z0-9]{16}/

/** A well-known fact: shown to the person with what it does, and checked for its value's shape. */
export interface KnownFact {
    key: string

    /** tf_var_ style: the key is a prefix and the rest names the variable. */
    family?: boolean

    /** A list of values is allowed; otherwise exactly one. */
    many?: boolean

    /** Kept out of the model's prompt: the harness reads it and the model never sees it. */
    hidden?: boolean

    /** A boundary: while set, the flags that would point the tool elsewhere are refused. */
    pin?: boolean

    /** What a value looks like. */
    value: string

    /** What the harness does with it. */
    effect: string
    check?: (v: string) => boolean
}

const re = (r: RegExp): ((v: string) => boolean) => (v: string): boolean => r.test(v)

const ROLE_ARN = /^arn:(aws|aws-cn|aws-us-gov):iam::[0-9]{12}:role\/(?:[A-Za-z0-9+=,.@_-]+\/)*[A-Za-z0-9+=,.@_-]{1,64}$/
const IDENT = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,127}$/
const NAME = /^[A-Za-z0-9._/-]{1,128}$/
const PROFILE = /^[A-Za-z0-9._-]{1,64}$/
const HOST = /^[A-Za-z0-9]([A-Za-z0-9.-]{0,251}[A-Za-z0-9])?(:[0-9]{1,5})?$/
const HOST_PATH = /^(\/|~\/)[A-Za-z0-9._/+@:~-]{0,300}$/
const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/

const isRelDir = (s: string): boolean =>
    /^[A-Za-z0-9._/-]{1,200}$/.test(s) && !s.startsWith('/') && !s.startsWith('-') && !s.includes('//') && !s.split('/').includes('..')

const isHostPath = (s: string): boolean => HOST_PATH.test(s) && !s.split('/').includes('..')

const isSeconds = (s: string): boolean => /^[0-9]+$/.test(s) && Number(s) >= 900 && Number(s) <= 43200

export const KNOWN_FACTS: KnownFact[] = [
    { key: 'aws_role_arn', many: true, pin: true, check: re(ROLE_ARN), value: 'IAM role ARNs', effect: 'The roles the AWS tool may assume without asking. With one value, the default role. Terraform uses the default role\'s credentials.' },
    { key: 'aws_account_id', many: true, pin: true, check: re(/^[0-9]{12}$/), value: '12-digit account ids', effect: 'Guard: the caller identity\'s account must be listed once the role resolves, or the call is refused.' },
    { key: 'aws_region', check: re(/^[a-z]{2}(-[a-z]+)+-[0-9]{1,2}$/), value: 'an AWS region', effect: 'Sets AWS_REGION for AWS and Terraform. A --region flag still wins.' },
    { key: 'aws_profile', pin: true, check: re(PROFILE), value: 'a profile name from ~/.aws', effect: 'Sets AWS_PROFILE, which is also the identity a role is assumed from. --profile is refused.' },
    { key: 'aws_external_id', hidden: true, check: re(/^[A-Za-z0-9+=,.@:/_-]{2,512}$/), value: 'an external id', effect: 'Passed as --external-id when a role is assumed. Kept out of the prompt.' },
    { key: 'aws_session_seconds', check: isSeconds, value: '900 to 43200', effect: 'The lifetime of an assumed role session (default 3600).' },
    { key: 'terraform_dir', pin: true, check: isRelDir, value: 'a relative directory under the session root', effect: 'Terraform runs as terraform -chdir=DIR. A -chdir flag is refused.' },
    { key: 'terraform_workspace', pin: true, check: re(NAME), value: 'a workspace name', effect: 'Sets TF_WORKSPACE.' },
    { key: 'tf_var_', family: true, many: true, value: 'a string or a list', effect: 'tf_var_NAME sets TF_VAR_NAME for Terraform. A list becomes a JSON array. NAME is lowercase.' },
    { key: 'kubectl_context', pin: true, check: re(NAME), value: 'a kubeconfig context name', effect: 'Adds --context. A --context flag is refused.' },
    { key: 'kubectl_namespace', check: re(NAME), value: 'a namespace', effect: 'Adds --namespace unless the call names one.' },
    { key: 'kubectl_kubeconfig', pin: true, check: isHostPath, value: 'an absolute path or one under ~/', effect: 'Sets KUBECONFIG. A --kubeconfig flag is refused.' },
    { key: 'azure_subscription', pin: true, check: re(IDENT), value: 'a subscription id or name', effect: 'Adds --subscription to the az commands that take it, and sets ARM_SUBSCRIPTION_ID for Terraform.' },
    { key: 'azure_tenant', pin: true, check: re(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/), value: 'a tenant id', effect: 'Sets ARM_TENANT_ID for Terraform.' },
    { key: 'azure_resource_group', check: re(NAME), value: 'a resource group name', effect: 'Sets AZURE_DEFAULTS_GROUP, the group az uses when a command names none.' },
    { key: 'azure_location', check: re(NAME), value: 'an Azure location', effect: 'Sets AZURE_DEFAULTS_LOCATION.' },
    { key: 'azure_config_dir', pin: true, check: isHostPath, value: 'an absolute path or one under ~/', effect: 'Sets AZURE_CONFIG_DIR, which holds az\'s accounts and tokens.' },
    { key: 'gcloud_project', pin: true, check: re(/^[a-z][a-z0-9:.-]{3,61}$/), value: 'a project id', effect: 'Sets CLOUDSDK_CORE_PROJECT, and GOOGLE_PROJECT for Terraform. A --project flag is refused.' },
    { key: 'gcloud_account', pin: true, check: re(EMAIL), value: 'an account email', effect: 'Sets CLOUDSDK_CORE_ACCOUNT. A --account flag is refused.' },
    { key: 'gcloud_region', check: re(/^[a-z][a-z0-9-]{2,39}$/), value: 'a Compute region', effect: 'Sets CLOUDSDK_COMPUTE_REGION, and GOOGLE_REGION for Terraform.' },
    { key: 'gcloud_zone', check: re(/^[a-z][a-z0-9-]{2,39}$/), value: 'a Compute zone', effect: 'Sets CLOUDSDK_COMPUTE_ZONE, and GOOGLE_ZONE for Terraform.' },
    { key: 'gcloud_impersonate_service_account', pin: true, check: re(EMAIL), value: 'a service account email', effect: 'Sets CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT. Only a profile declares it.' },
    { key: 'gcloud_configuration', pin: true, check: re(PROFILE), value: 'a gcloud configuration name', effect: 'Sets CLOUDSDK_ACTIVE_CONFIG_NAME. A --configuration flag is refused.' },
    { key: 'github_host', check: re(HOST), value: 'a hostname', effect: 'Sets GH_HOST, the host gh uses when a command names none.' },
    { key: 'github_repo', check: re(/^([A-Za-z0-9.-]+\/)?[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/), value: '[HOST/]OWNER/REPO', effect: 'Sets GH_REPO, the repository gh uses outside a checkout.' },
    { key: 'gitlab_host', check: re(HOST), value: 'a hostname', effect: 'Sets GITLAB_HOST.' },
    { key: 'gitlab_repo', check: re(/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)+$/), value: 'GROUP/REPO', effect: 'Sets GITLAB_REPO.' },
    { key: 'gitlab_group', check: re(/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)+$/), value: 'a group path', effect: 'Sets GITLAB_GROUP.' },
    { key: 'pulumi_stack', check: re(NAME), value: 'a stack name', effect: 'Sets PULUMI_STACK.' },
    { key: 'pulumi_backend_url', pin: true, check: re(/^(https|file|s3|gs|azblob):\/\/[A-Za-z0-9._~:/?&=%@+,-]{1,300}$/), value: 'a URL with scheme https, file, s3, gs or azblob', effect: 'Sets PULUMI_BACKEND_URL.' },
    { key: 'heroku_app', check: re(NAME), value: 'an app name', effect: 'Sets HEROKU_APP.' },
    { key: 'fly_app', check: re(NAME), value: 'an app name', effect: 'Sets FLY_APP.' },
    { key: 'vercel_org_id', pin: true, check: re(IDENT), value: 'an organization id', effect: 'Sets VERCEL_ORG_ID.' },
    { key: 'vercel_project_id', pin: true, check: re(IDENT), value: 'a project id', effect: 'Sets VERCEL_PROJECT_ID.' },
    { key: 'vercel_scope', check: re(NAME), value: 'a team slug', effect: 'Adds --scope to the vercel commands that take it.' },
    { key: 'netlify_site_id', check: re(IDENT), value: 'a site id', effect: 'Sets NETLIFY_SITE_ID.' },
    { key: 'doctl_context', pin: true, check: re(NAME), value: 'a doctl context name', effect: 'Sets DIGITALOCEAN_CONTEXT. A --context flag is refused.' },
    { key: 'onepassword_account', pin: true, check: re(IDENT), value: 'an account sign-in address or id', effect: 'Sets OP_ACCOUNT. An --account flag is refused.' },
    { key: 'vulnetix_org_id', check: re(IDENT), value: 'an organization id', effect: 'Sets VULNESIS_ORG_ID for the Vulnesis tool.' },
    { key: 'vulnetix_project', check: re(IDENT), value: 'a project name', effect: 'Sets VULNESIS_PROJECT.' },
    { key: 'vulnetix_namespace', check: re(IDENT), value: 'a namespace', effect: 'Sets VULNESIS_NAMESPACE.' },
    { key: 'vulnetix_environment', check: re(IDENT), value: 'an environment name', effect: 'Sets VULNESIS_ENVIRONMENT.' },
]

/** The well-known fact a key names, or undefined for a plain one the model is simply shown. */
export const lookupFact = (key: string): KnownFact | undefined =>
    KNOWN_FACTS.find(e => (e.family ? key.startsWith(e.key) : e.key === key))

/** The keys to offer when a person adds a fact (a family offers its prefix). */
export const factKeySuggestions = (): string[] => KNOWN_FACTS.map(e => e.key)

/** One line of printable text: no control or format characters, at most `max` characters. */
const cleanValue = (s: string): boolean =>
    s.length > 0 && [...s].length <= FACT_MAX_VALUE_CHARS && s === s.trim() && !/[\p{Cc}\p{Cf}]/u.test(s)

export const emptyFact = (): FactDraft => ({ key: '', values: [] })

/** A row with nothing in it is left out of the profile, so a blank row never blocks saving. */
const isBlank = (f: FactDraft): boolean => !f.key.trim() && !f.values.some(v => v.trim())

/**
 * Reads the `facts` of a profile. A fact is a string or a list of strings; YAML
 * writes a number or a boolean without quotes, so those read as their text. Null
 * means the value has a shape the editor cannot hold, so the caller keeps it as it
 * was read instead of dropping it.
 */
export const factsFromJson = (v: unknown): FactDraft[] | null => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null

    const scalar = (x: unknown): string | null =>
        typeof x === 'string' ? x : typeof x === 'number' || typeof x === 'boolean' ? String(x) : null
    const out: FactDraft[] = []

    for (const [key, raw] of Object.entries(v as Record<string, unknown>)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') return null

        const items = Array.isArray(raw) ? raw.map(scalar) : [scalar(raw)]

        if (items.some(x => x === null)) return null
        out.push({ key, values: items as string[] })
    }

    return out
}

/** The facts as Belai's JSON: one value as a string, several as a list. Blank rows and values are left out. */
export const factsJson = (facts: FactDraft[]): Record<string, Json> | undefined => {
    const o: Record<string, Json> = {}

    for (const f of facts) {
        const key = f.key.trim()
        const values = f.values.map(v => v.trim()).filter(Boolean)

        if (!key || !values.length || key in o) continue
        o[key] = values.length === 1 ? values[0] : values
    }

    return Object.keys(o).length ? o : undefined
}

/** The checks on a profile's facts, the same ones the host applies when the profile is installed. */
export const factChecks = (facts: FactDraft[]): BuilderCheck[] => {
    const out: BuilderCheck[] = []
    const err = (text: string): void => { out.push({ ok: false, level: 'error', section: 'facts', text }) }
    const rows = facts.filter(f => !isBlank(f))
    const seen = new Set<string>()

    if (rows.length > FACTS_MAX_KEYS) err(`An agent declares at most ${FACTS_MAX_KEYS} facts`)

    for (const f of rows) {
        const key = f.key.trim()
        const values = f.values.map(v => v.trim()).filter(Boolean)

        if (!key) {
            err('A fact has values but no name')
            continue
        }
        if (!KEY_SHAPE.test(key)) {
            err(`"${key}" is not a fact name: use lowercase letters, digits and underscores, starting with a letter, up to 64 characters`)
            continue
        }
        if (seen.has(key)) err(`The fact ${key} is declared twice`)
        seen.add(key)
        if (SECRET_SUFFIXES.some(s => key.endsWith(s))) {
            err(`${key} names a secret. Facts are shown to the model, so keep credentials out of them`)
        }
        if (!values.length) {
            err(`${key} has no value`)
            continue
        }
        if (values.length > FACT_MAX_VALUES) err(`${key} holds at most ${FACT_MAX_VALUES} values`)
        for (const v of values) {
            if (!cleanValue(v)) err(`${key}: each value is one clean line of at most ${FACT_MAX_VALUE_CHARS} characters`)
            else if (ACCESS_KEY_ID.test(v)) err(`${key}: a value looks like an AWS access key id. Facts are shown to the model, so keep credentials out of them`)
        }

        const known = lookupFact(key)

        if (!known) continue
        if (!known.many && values.length !== 1) {
            err(`${key} takes one value`)
            continue
        }
        if (known.family) {
            if (!FAMILY_NAME.test(key.slice(known.key.length))) err(`${key}: the part after ${known.key} must be a lowercase variable name`)
            continue
        }
        for (const v of values) {
            if (known.check && !known.check(v)) err(`${key}: "${v}" is not ${known.value}`)
        }
    }

    return out
}
