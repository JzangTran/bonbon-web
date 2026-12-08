import { t } from '@/shared/i18n'
import { PageTabs } from '@/shared/ui/workspace-slots'
import { consolePath } from '@/shared/config/sites'

/** The administrator's home: a starting point with the work queues, the platform's numbers, what moved away from its usual and what customers ask "Hỏi AI". */
export function AdminHomeTabs() {
  return (
    <PageTabs
      label={t('Trang chủ quản trị')}
      tabs={[
        { id: 'overview', label: t('Tổng quan'), to: consolePath() },
        { id: 'statistics', label: t('Thống kê hệ thống'), to: consolePath('/statistics') },
        { id: 'anomalies', label: t('Điểm bất thường'), to: consolePath('/anomalies') },
        { id: 'assistant', label: t('Hỏi AI'), to: consolePath('/assistant') },
      ]}
    />
  )
}
