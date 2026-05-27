import { Memo } from '@/types/memo'
import { supabase } from '@/utils/supabase'

interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  created_at: string
  updated_at: string
}

function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    summary: row.summary ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const memoRepository = {
  async getMemos(): Promise<Memo[]> {
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data as MemoRow[]).map(rowToMemo)
  },

  async addMemo(memo: Memo): Promise<Memo> {
    const { data, error } = await supabase
      .from('memos')
      .insert({
        id: memo.id,
        title: memo.title,
        content: memo.content,
        category: memo.category,
        tags: memo.tags,
        summary: memo.summary ?? null,
        created_at: memo.createdAt,
        updated_at: memo.updatedAt,
      })
      .select()
      .single()

    if (error) throw error
    return rowToMemo(data as MemoRow)
  },

  async updateMemo(memo: Memo): Promise<void> {
    const { error } = await supabase
      .from('memos')
      .update({
        title: memo.title,
        content: memo.content,
        category: memo.category,
        tags: memo.tags,
        summary: memo.summary ?? null,
        updated_at: memo.updatedAt,
      })
      .eq('id', memo.id)

    if (error) throw error
  },

  async updateMemoSummary(id: string, summary: string): Promise<void> {
    const { error } = await supabase
      .from('memos')
      .update({ summary })
      .eq('id', id)

    if (error) throw error
  },

  async deleteMemo(id: string): Promise<void> {
    const { error } = await supabase.from('memos').delete().eq('id', id)
    if (error) throw error
  },

  async clearMemos(): Promise<void> {
    const { error } = await supabase.from('memos').delete().neq('id', '')
    if (error) throw error
  },
}
