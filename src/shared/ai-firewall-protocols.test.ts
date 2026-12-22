import { describe, expect, it } from 'vitest'
import {
    FIREWALL_PROTOCOLS,
    protocolIdForWire,
    protocolLabel,
    wireForProtocol,
    wireLabel,
} from './ai-firewall-protocols'

describe('wire ids', () => {
    it('maps every protocol to its gateway wire id', () => {
        expect(wireForProtocol('openai-chat')).toBe('chat')
        expect(wireForProtocol('openai-responses')).toBe('responses')
        expect(wireForProtocol('anthropic-messages')).toBe('messages')
        expect(wireForProtocol('kiro')).toBe('kiro')
    })

    it('round-trips every protocol the console lists', () => {
        for (const p of FIREWALL_PROTOCOLS) {
            expect(protocolIdForWire(wireForProtocol(p.id))).toBe(p.id)
        }
    })

    it('does not mistake a protocol id for a wire id', () => {
        expect(protocolIdForWire('openai-chat')).toBeNull()
        expect(protocolIdForWire('')).toBeNull()
        expect(protocolIdForWire(null)).toBeNull()
    })
})

describe('wireLabel', () => {
    it('prints the protocol label for each known wire', () => {
        expect(wireLabel('chat')).toBe('OpenAI Chat')
        expect(wireLabel('responses')).toBe('OpenAI Responses')
        expect(wireLabel('messages')).toBe('Anthropic Messages')
        expect(wireLabel('kiro')).toBe('Kiro')
    })

    it('shows a wire this build does not know as it arrived', () => {
        expect(wireLabel('gemini')).toBe('gemini')
    })

    it('is empty for an absent wire', () => {
        expect(wireLabel('')).toBe('')
        expect(wireLabel(undefined)).toBe('')
    })

    it('agrees with protocolLabel', () => {
        expect(wireLabel('kiro')).toBe(protocolLabel('kiro'))
    })
})
