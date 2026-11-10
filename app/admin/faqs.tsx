import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadFaqs } from '@/services/adminService';
import type { FaqCard } from '@/types/database';
import { colors, space } from '@/theme';

const openFaq = (id: string) => router.push(`/admin/faq/${id}` as Href);

const COLS = {
  question: { label: 'Question', flex: 4 },
  category: { label: 'Category', flex: 1.2 },
  source: { label: 'Source', width: 150 },
  status: { label: 'Status', width: 130 },
  go: { label: '', width: 28, align: 'right' },
} satisfies Record<string, Column>;

type Filter = 'all' | 'most' | 'website' | 'team' | 'hidden';
const TESTS: Record<Filter, (f: FaqCard) => boolean> = {
  all: () => true,
  most: (f) => f.is_most_asked,
  website: (f) => f.owner === 'SGT University website',
  team: (f) => f.owner !== 'SGT University website' && !f.is_sample,
  hidden: (f) => !f.is_published || f.is_sample,
};

export default function AdminFaqsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadFaqs);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  useReloadOnFocus(reload);

  const q = query.trim().toLowerCase();
  const count = (k: Filter) => data?.filter(TESTS[k]).length;
  const rows = (data ?? []).filter(
    (f) => TESTS[filter](f) && (!q || `${f.question_en} ${f.question_hinglish ?? ''} ${f.category} ${f.answer}`.toLowerCase().includes(q)),
  );

  return (
    <AdminPage
      title="Ask Me answers"
      description="Ask Me only answers from these cards. Write answers you have checked."
      refreshing={refreshing}
      onRefresh={refresh}
      actions={<AdminButton variant="primary" icon="plus" label="Add an answer" onPress={() => openFaq('new')} />}>
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder="Search questions and answers" />
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              items={[
                { key: 'all', label: 'All', count: count('all') },
                { key: 'most', label: 'Most asked', count: count('most') },
                { key: 'team', label: 'Team', count: count('team') },
                { key: 'website', label: 'SGT website', count: count('website') },
                { key: 'hidden', label: 'Hidden', count: count('hidden') },
              ]}
            />
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table
            columns={Object.values(COLS)}
            empty={
              data?.length
                ? <EmptyState icon="search" title="No answers match" text="Try another search or filter." />
                : <EmptyState icon="message-circle" title="No answers yet" action={<AdminButton variant="primary" icon="plus" label="Add an answer" onPress={() => openFaq('new')} />} />
            }>
            {rows.map((f) => (
              <Row key={f.id} onPress={() => openFaq(f.id)} accessibilityLabel={f.question_en}>
                <Cell {...COLS.question}>
                  <View style={[styles.q, !f.is_published && styles.muted]}>
                    {/* The star keeps its own slot in every row, so all questions start at the same line. */}
                    <View style={styles.star}>{f.is_most_asked && <Feather name="star" size={14} color={colors.warningText} accessibilityLabel="Most asked" />}</View>
                    <View style={styles.flex}>
                      <AppText variant="smallMedium" numberOfLines={1}>{f.question_en}</AppText>
                      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>{f.answer}</AppText>
                    </View>
                  </View>
                </Cell>
                <Cell {...COLS.category}><AppText variant="small" color={colors.textMuted} numberOfLines={1}>{f.category}</AppText></Cell>
                <Cell {...COLS.source}>
                  <Badge label={f.owner === 'SGT University website' ? 'SGT website' : f.is_sample ? 'Sample' : 'Team'} tone={f.owner === 'SGT University website' ? 'info' : f.is_sample ? 'warning' : 'neutral'} />
                </Cell>
                <Cell {...COLS.status}>
                  <Badge label={f.is_published ? 'Published' : 'Hidden'} tone={f.is_published ? 'success' : 'neutral'} dot />
                </Cell>
                <Cell {...COLS.go}><Feather name="chevron-right" size={16} color={colors.textFaint} /></Cell>
              </Row>
            ))}
          </Table>
        )}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  toolbar: { padding: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pad: { padding: space.lg - 4 },
  q: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  star: { width: 14, alignItems: 'center' },
  muted: { opacity: 0.6 },
});
