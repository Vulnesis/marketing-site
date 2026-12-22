import { useRateLimitStore } from '@/stores/rate-limit'
import { Validator } from '@cfworker/json-schema'
import type { Artifact, Finding, Link, Session } from '@prisma/client'
import { Prisma, PrismaClient } from '@prisma/client'
import * as sarifSchema from "@schemas/sarif-schema-2.1.0.json"
import { default as axios } from 'axios'
import * as scrypt from 'scrypt-js'
import { ApiCache } from './api-cache'
import { timeAgo as momentTimeAgo } from './datetime'
import {
    createSignaturePayload,
    generateHmacSignature,
    payloadToBytes,
} from './hmac'
import { FetchResponse } from './interfaces'
import { publicRoutePaths } from './routes'

// Backend-only imports - stubbed for frontend build
const detectSarifVariant = (obj: any) => 'unknown'
const validateSarifStructure = (obj: any) => ({ valid: false, errors: ['Not implemented in frontend'] })
const normalizeGhsaIdentifier = (id: string) => id
const getExistingCvssVector = async (...args: any[]) => null
const generateCvssVectorForCVE = async (...args: any[]) => null

export const CF_ZEROTRUST_TEAM = "vulnetix-staff"
export const CF_ZEROTRUST_URL = `https://${CF_ZEROTRUST_TEAM}.cloudflareaccess.com`

// User-Agent constant for all HTTP requests
export const VULNETIX_USER_AGENT = "Vulnetix-Client/1.0"

// Re-export route configurations from centralized routes file
export { publicRoutePaths }

// Time ago function export
export { timeAgo } from './datetime'

// Client class for API calls
export class Client {
    private baseURL: string

    constructor(baseURL?: string) {
        this.baseURL = baseURL || '/api'
    }

    async get(path: string, config?: any) {
        return axios.get(`${this.baseURL}${path}`, config)
    }

    async post(path: string, data?: any, config?: any) {
        return axios.post(`${this.baseURL}${path}`, data, config)
    }

    async put(path: string, data?: any, config?: any) {
        return axios.put(`${this.baseURL}${path}`, data, config)
    }

    async delete(path: string, config?: any) {
        return axios.delete(`${this.baseURL}${path}`, config)
    }
}

// Utility functions
export function hex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')
}

export function isJSON(str: string): boolean {
    try {
        JSON.parse(str)
        
        return true
    } catch {
        return false
    }
}

export function isSARIF(obj: any): boolean {
    return obj && obj.version && obj.runs && Array.isArray(obj.runs)
}

export function decodeFromBase64(base64: string): string {
    return atob(base64)
}

export function convertIsoDatesToTimestamps(obj: any): any {
    if (obj === null || typeof obj !== 'object') {
        return obj
    }

    if (Array.isArray(obj)) {
        return obj.map(convertIsoDatesToTimestamps)
    }

    const result: any = {}
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
            result[key] = new Date(value).getTime()
        } else if (typeof value === 'object') {
            result[key] = convertIsoDatesToTimestamps(value)
        } else {
            result[key] = value
        }
    }
    
    return result
}

// Placeholder for OSV class
export class OSV {
    static async query(...args: any[]) {
        return null
    }
}

// Get display aliases
export function getDisplayAliases(vuln: any): string[] {
    const aliases: string[] = []
    if (vuln.cveId) aliases.push(vuln.cveId)
    if (vuln.ghsaId) aliases.push(vuln.ghsaId)
    if (vuln.aliases) {
        aliases.push(...vuln.aliases)
    }
    
    return [...new Set(aliases)]
}
