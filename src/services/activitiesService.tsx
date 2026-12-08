
import { supabase } from './supabase';

// Jenis aktivitas yang akan dicatat
export type UserActivityType =
  | 'project_viewed'
  | 'project_started'
  | 'project_completed'
  | 'favorite_added'
  | 'favorite_removed';

// Struktur data aktivitas
export interface UserActivity {
  id: string;
  user_id: string;
  activity_type: UserActivityType;
  title: string;
  description: string;
  project_id: string | null;
  project_title: string | null;
  source_creation_id?: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

// Parameter untuk menyimpan aktivitas
interface LogActivityParams {
  activityType: UserActivityType;
  title: string;
  description: string;
  projectId?: string;
  projectTitle?: string;
  sourceCreationId?: string;
  metadata?: Record<string, unknown>;
}

// ======================================
// 1. MENYIMPAN AKTIVITAS USER
// ======================================

export async function logUserActivity(
  params: LogActivityParams
): Promise<{ error: any }> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        error: authError ?? new Error('User belum login'),
      };
    }

    const { error } = await supabase
      .from('user_activities')
      .insert({
        user_id: user.id,
        activity_type: params.activityType,
        title: params.title,
        description: params.description,
        project_id: params.projectId ?? null,
        project_title: params.projectTitle ?? null,
        source_creation_id: params.sourceCreationId ?? null,
        metadata: params.metadata ?? {},
      });

    if (error) {
      console.log('Gagal menyimpan aktivitas:', error.message);
    }

    return { error };

  } catch (error: any) {
    console.log('Activity error:', error);

    return { error };
  }
}

// ======================================
// 2. MENGAMBIL RIWAYAT AKTIVITAS USER
// ======================================

export async function getUserActivities(): Promise<{
  data: UserActivity[];
  error: any;
}> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        data: [],
        error: authError ?? new Error('User belum login'),
      };
    }

    const allActivities: UserActivity[] = [];
    const pageSize = 500;

    // Mengambil data secara bertahap
    // supaya seluruh history dapat ditampilkan
    for (let from = 0; ; from += pageSize) {

      const { data, error } = await supabase
        .from('user_activities')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) {
        return {
          data: allActivities,
          error,
        };
      }

      const rows = (data ?? []) as UserActivity[];

      allActivities.push(...rows);

      // Berhenti jika data sudah habis
      if (rows.length < pageSize) {
        break;
      }
    }

    return {
      data: allActivities,
      error: null,
    };

  } catch (error: any) {
    console.log('Gagal mengambil riwayat:', error);

    return {
      data: [],
      error,
    };
  }
}
