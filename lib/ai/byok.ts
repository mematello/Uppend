import { SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { PROVIDER_DISPLAY_NAMES } from './providers';

export interface EncryptedKey {
  encrypted_key: string;
  iv: string;
  auth_tag: string;
}

export interface ByokState {
  hasCustomKey: boolean;
  keysByProvider: Record<string, EncryptedKey>;
  orderedProviders: string[];
  preferredModel: string | undefined;
}

export async function resolveByokState(supabase: SupabaseClient, userId: string): Promise<ByokState> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('preferred_provider, preferred_model')
    .eq('id', userId)
    .maybeSingle();
  if (profileError) throw profileError;

  const preferredProvider = profile?.preferred_provider || null;

  const { data: keysData, error: keysError } = await supabase
    .from('user_api_keys')
    .select('provider, encrypted_key, iv, auth_tag')
    .eq('user_id', userId);
  if (keysError) throw keysError;

  const keysByProvider: Record<string, EncryptedKey> = {};
  if (keysData) {
    for (const row of keysData) {
      keysByProvider[row.provider] = {
        encrypted_key: row.encrypted_key,
        iv: row.iv,
        auth_tag: row.auth_tag
      };
    }
  }

  const hasKeys = Object.keys(keysByProvider).length > 0;
  
  const orderedProviders: string[] = [];
  if (hasKeys) {
    const allowlist = ['google', 'groq'];
    const activeProviders = allowlist.filter(p => !!keysByProvider[p]);
    
    if (preferredProvider && activeProviders.includes(preferredProvider)) {
      orderedProviders.push(preferredProvider);
    }
    
    for (const provider of activeProviders) {
      if (!orderedProviders.includes(provider)) {
        orderedProviders.push(provider);
      }
    }
  }

  const hasCustomKey = orderedProviders.length > 0;

  return {
    hasCustomKey,
    keysByProvider,
    orderedProviders,
    preferredModel: profile?.preferred_model || undefined
  };
}

export function buildExhaustionResponse(
  hasCustomKey: boolean,
  byokState: ByokState | null,
  providerFailures: Record<string, string>,
  retryAfterSeconds: number | undefined,
  isUnavailableError: boolean = false
) {
  if (hasCustomKey && byokState) {
    let allRejected = true;
    const details: string[] = [];
    
    for (const p of byokState.orderedProviders) {
      const status = providerFailures[p] || 'not tried';
      const displayName = PROVIDER_DISPLAY_NAMES[p] || p;
      details.push(`${displayName} (${status})`);
      if (status !== 'rejected') {
        allRejected = false;
      }
    }

    if (allRejected && byokState.orderedProviders.length > 0) {
      return NextResponse.json({ 
        error: 'Your custom API key is invalid or expired. Please update it in your profile.', 
        message: `All your provided keys were invalid or rejected. ${details.join(', ')}`, 
        byok: true 
      }, { status: 401 });
    }

    return NextResponse.json({
      error: 'all_models_exhausted',
      byok: true,
      message: `Your models are exhausted or blocked: ${details.join(', ')}`,
      retryAfterSeconds: retryAfterSeconds || 60,
      partialData: null
    }, { status: 429 });
  }

  if (isUnavailableError) {
    return NextResponse.json({
      error: 'service_unavailable',
      message: 'The AI model is currently experiencing high demand. Please try again in a few moments.'
    }, { status: 503 });
  }

  return NextResponse.json({
    error: 'all_models_exhausted',
    retryAfterSeconds: retryAfterSeconds || 60
  }, { status: 429 });
}
