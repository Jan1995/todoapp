import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';

let envLoaded = false;

interface SupabaseCredentials {
  url: string;
  anonKey: string;
}

function loadEnv(): void {
  if (envLoaded) {
    return;
  }

  try {
    // 先加载 .env.local 文件（最高优先级）
    try {
      require('dotenv').config();
      console.log('[SupabaseClient] 加载 .env.local 文件');
    } catch {
      // dotenv not available
    }

    // 如果本地已经有配置，直接使用，不尝试从 Coze 获取
    if ((process.env.COZE_SUPABASE_URL && process.env.COZE_SUPABASE_URL !== '') ||
        (process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY !== '')) {
      console.log('[SupabaseClient] 使用本地环境变量配置');
      envLoaded = true;
      return;
    }

    // 尝试从 Coze 平台获取环境变量（仅当本地无配置时）
    console.log('[SupabaseClient] 本地无配置，尝试从 Coze 平台获取');
    const pythonCode = `
import os
import sys
try:
    from coze_workload_identity import Client
    client = Client()
    env_vars = client.get_project_env_vars()
    client.close()
    for env_var in env_vars:
        print(f"{env_var.key}={env_var.value}")
except Exception as e:
    print(f"# Error: {e}", file=sys.stderr)
`;

    const output = execSync(`python3 -c '${pythonCode.replace(/'/g, "'\"'\"'")}'`, {
      encoding: 'utf-8',
      timeout: 10000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const lines = output.trim().split('\n');
    for (const line of lines) {
      if (line.startsWith('#')) continue;
      const eqIndex = line.indexOf('=');
      if (eqIndex > 0) {
        const key = line.substring(0, eqIndex);
        let value = line.substring(eqIndex + 1);
        if ((value.startsWith("'") && value.endsWith("'")) ||
            (value.startsWith('"') && value.endsWith('"'))) {
          value = value.slice(1, -1);
        }
        // 只有本地环境变量不存在时才设置
        if (!process.env[key]) {
          process.env[key] = value;
          console.log(`[SupabaseClient] 从 Coze 加载环境变量: ${key}`);
        }
      }
    }

    envLoaded = true;
  } catch (error) {
    console.error('[SupabaseClient] 加载环境变量失败:', error);
    envLoaded = true;
  }
}

function getSupabaseCredentials(): SupabaseCredentials {
  loadEnv();

  // 强制使用正确的 Supabase 配置（临时解决方案）
  const FORCE_SUPABASE_URL = process.env.DATABASE_URL || 'https://goxgjtisghqvwjkmmfwa.supabase.co';
  const FORCE_SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdveGdqdGlzZ2hxdndqa21tZndhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxMzYzMTAsImV4cCI6MjA4ODcxMjMxMH0.JtwndQZdxC8-UNYtzgCMRECQvFu62d0EXusjLdUAczU';

  const url = FORCE_SUPABASE_URL;
  const anonKey = FORCE_SUPABASE_KEY;

  console.log('[SupabaseClient] 使用 Supabase URL:', url);

  if (!url || url === '') {
    throw new Error('COZE_SUPABASE_URL or DATABASE_URL is not set');
  }
  if (!anonKey || anonKey === '') {
    throw new Error('COZE_SUPABASE_ANON_KEY or SUPABASE_ANON_KEY is not set');
  }

  return { url, anonKey };
}

function getSupabaseClient(token?: string): SupabaseClient {
  const { url, anonKey } = getSupabaseCredentials();

  if (token) {
    return createClient(url, anonKey, {
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
      db: {
        schema: 'public',
        timeout: 60000,
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return createClient(url, anonKey, {
    db: {
      schema: 'public',
      timeout: 60000,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export { loadEnv, getSupabaseCredentials, getSupabaseClient };
