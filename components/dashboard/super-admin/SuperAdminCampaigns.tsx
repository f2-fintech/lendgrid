'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Sparkles,
  Send,
  Mail,
  Bell,
  Upload,
  Plus,
  Trash2,
  Eye,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Wand2,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/lib/auth'
import { useSuperAdminPermissions } from '@/lib/super-admin-permissions'
import { uploadToS3 } from '@/lib/utils'
import {
  useDeletePartnerCampaign,
  usePartnerCampaigns,
  useSendCampaignBroadcast,
  useSendCampaignTestEmail,
  useUpsertPartnerCampaign,
} from '@/hooks/use-campaigns'
import type { PartnerCampaign } from '@/lib/campaigns-api'

// Format UTC ISO string into YYYY-MM-DDTHH:mm in IST (+05:30) for datetime-local input
function toIstInputValue(iso?: string | null): string {
  if (!iso) return ''
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return ''
  const ist = new Date(ms + 330 * 60 * 1000)
  return ist.toISOString().slice(0, 16)
}

function istInputToIso(val: string): string {
  if (!val) return new Date().toISOString()
  // Input has no zone, treat it explicitly as IST (+05:30)
  const parsed = new Date(`${val}:00+05:30`)
  return Number.isNaN(parsed.getTime()) ? new Date(val).toISOString() : parsed.toISOString()
}

function buildNewYear2027Preset() {
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://lendgrid.in'
  return {
    id: undefined as string | undefined,
    title: 'Happy New Year 2027!',
    subtitle: 'A Year of Possibilities Awaits!',
    countdownTitle: 'Counting Down to 2027 ✨',
    countdownSubtitle:
      'Get ready for a brand-new year of bigger milestones, faster closures, and stronger partnerships.',
    emailSubject: 'A Year of Possibilities Awaits! ✨ Happy New Year 2027',
    introText:
      "As the year comes to a close, it's time to celebrate the moments, milestones and partnerships that made it memorable!\n\nAnd as we step into 2027, may new opportunities, bigger achievements and exciting possibilities come your way.",
    sectionHeading: "As We Welcome 2027, Let's Aim for More!",
    highlights: [
      '✨ More opportunities to grow.',
      '🏡 More families moving closer to their dream homes.',
      '🚀 More milestones to achieve.',
      '🤝 Stronger partnerships and bigger possibilities.',
    ],
    closingText:
      "Here's to making 2027 another year of growth, progress and possibilities.",
    signature: 'LendGrid',
    hashtag: '#GrowWithLendGrid',
    bannerUrl: `${origin}/new-year-2027-banner.jpg`,
    visibleFromIst: '2026-12-31T00:00',
    countdownTargetIst: '2027-01-01T00:00',
    visibleUntilIst: '2027-01-02T00:00',
    targetRoles: ['aggregator_admin', 'aggregator_member'],
    isActive: true,
  }
}

export function SuperAdminCampaigns() {
  const { role, loading, user } = useAuth('super_admin')
  const { canDelete, canSendMail } = useSuperAdminPermissions(user)
  const { toast } = useToast()
  const allowed = !loading && role === 'super_admin'

  const { data: campaigns = [], isLoading } = usePartnerCampaigns(allowed)
  const upsertMutation = useUpsertPartnerCampaign()
  const deleteMutation = useDeletePartnerCampaign()
  const testEmailMutation = useSendCampaignTestEmail()
  const broadcastMutation = useSendCampaignBroadcast()

  const [form, setForm] = useState(buildNewYear2027Preset)
  const [highlightsText, setHighlightsText] = useState(() =>
    buildNewYear2027Preset().highlights.join('\n'),
  )
  const [uploadingBanner, setUploadingBanner] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [testName, setTestName] = useState('Partner')
  const [confirmBroadcastOpen, setConfirmBroadcastOpen] = useState(false)
  const [sendEmailFlag, setSendEmailFlag] = useState(true)
  const [sendPushFlag, setSendPushFlag] = useState(true)
  const fileRef = useRef<HTMLInputElement>(null)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (initializedRef.current || isLoading) return
    if (campaigns.length > 0) {
      loadIntoForm(campaigns[0])
      initializedRef.current = true
    }
  }, [campaigns, isLoading])

  function loadIntoForm(c: PartnerCampaign) {
    setForm({
      id: c._id,
      title: c.title,
      subtitle: c.subtitle || '',
      countdownTitle: c.countdownTitle || '',
      countdownSubtitle: c.countdownSubtitle || '',
      emailSubject: c.emailSubject,
      introText: c.introText,
      sectionHeading: c.sectionHeading || '',
      highlights: c.highlights || [],
      closingText: c.closingText || '',
      signature: c.signature || 'LendGrid',
      hashtag: c.hashtag || '',
      bannerUrl: c.bannerUrl || '',
      visibleFromIst: toIstInputValue(c.visibleFrom),
      countdownTargetIst: toIstInputValue(c.countdownTargetAt),
      visibleUntilIst: toIstInputValue(c.visibleUntil),
      targetRoles: c.targetRoles?.length ? c.targetRoles : ['aggregator_admin', 'aggregator_member'],
      isActive: c.isActive,
    })
    setHighlightsText((c.highlights || []).join('\n'))
  }

  function applyPreset() {
    const p = buildNewYear2027Preset()
    setForm((prev) => ({ ...p, id: prev.id }))
    setHighlightsText(p.highlights.join('\n'))
    toast({
      title: 'New Year 2027 template loaded',
      description: 'Review details and click Save Campaign.',
    })
  }

  const parsedHighlights = useMemo(
    () =>
      highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [highlightsText],
  )

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingBanner(true)
    try {
      const url = await uploadToS3(file, 'campaigns')
      setForm((prev) => ({ ...prev, bannerUrl: url }))
      toast({ title: 'Banner uploaded to S3' })
    } catch (err: any) {
      toast({
        title: 'Upload failed',
        description: err?.message || 'Could not upload banner image',
        variant: 'destructive',
      })
    } finally {
      setUploadingBanner(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleSave(): Promise<PartnerCampaign | null> {
    try {
      const saved = await upsertMutation.mutateAsync({
        id: form.id,
        title: form.title,
        subtitle: form.subtitle,
        countdownTitle: form.countdownTitle,
        countdownSubtitle: form.countdownSubtitle,
        emailSubject: form.emailSubject,
        introText: form.introText,
        sectionHeading: form.sectionHeading,
        highlights: parsedHighlights,
        closingText: form.closingText,
        signature: form.signature,
        hashtag: form.hashtag,
        bannerUrl: form.bannerUrl,
        countdownTargetAt: istInputToIso(form.countdownTargetIst),
        visibleFrom: istInputToIso(form.visibleFromIst),
        visibleUntil: istInputToIso(form.visibleUntilIst),
        targetRoles: form.targetRoles,
        isActive: form.isActive,
      })
      loadIntoForm(saved)
      toast({
        title: 'Campaign saved',
        description: 'Live countdown / celebration window updated.',
      })
      return saved
    } catch (err: any) {
      toast({
        title: 'Failed to save campaign',
        description: err?.message || 'Please check all required fields.',
        variant: 'destructive',
      })
      return null
    }
  }

  async function handleSendTestEmail() {
    if (!canSendMail) {
      toast({
        title: 'Action Restricted',
        description: 'Only Super Admin can send emails.',
        variant: 'destructive',
      })
      return
    }
    if (!testEmail.trim()) {
      toast({
        title: 'Enter a test email address',
        variant: 'destructive',
      })
      return
    }
    const saved = await handleSave()
    if (!saved?._id) return

    try {
      const res = await testEmailMutation.mutateAsync({
        campaignId: saved._id,
        testEmail: testEmail.trim(),
        recipientName: testName.trim() || 'Partner',
      })
      toast({
        title: res.success ? 'Test email sent!' : 'Failed',
        description: res.message,
        variant: res.success ? 'default' : 'destructive',
      })
    } catch (err: any) {
      toast({
        title: 'Test email failed',
        description: err?.message || 'Error sending test email',
        variant: 'destructive',
      })
    }
  }

  async function handleBroadcast() {
    if (!canSendMail) {
      toast({
        title: 'Action Restricted',
        description: 'Only Super Admin can send broadcasts.',
        variant: 'destructive',
      })
      return
    }
    const saved = await handleSave()
    if (!saved?._id) return

    try {
      const res = await broadcastMutation.mutateAsync({
        campaignId: saved._id,
        sendEmail: sendEmailFlag,
        sendNotification: sendPushFlag,
      })
      setConfirmBroadcastOpen(false)
      toast({
        title: 'Broadcast complete',
        description: res.message,
      })
    } catch (err: any) {
      toast({
        title: 'Broadcast failed',
        description: err?.message || 'Failed to broadcast campaign',
        variant: 'destructive',
      })
    }
  }

  async function handleDelete(id: string) {
    if (!canDelete) {
      toast({
        title: 'Action Restricted',
        description: 'You do not have permission to delete campaigns.',
        variant: 'destructive',
      })
      return
    }
    try {
      await deleteMutation.mutateAsync(id)
      if (form.id === id) {
        const p = buildNewYear2027Preset()
        setForm(p)
        setHighlightsText(p.highlights.join('\n'))
      }
      toast({ title: 'Campaign deleted' })
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err?.message,
        variant: 'destructive',
      })
    }
  }

  function toggleRole(roleKey: string) {
    setForm((prev) => {
      const exists = prev.targetRoles.includes(roleKey)
      const next = exists
        ? prev.targetRoles.filter((r) => r !== roleKey)
        : [...prev.targetRoles, roleKey]
      return { ...prev, targetRoles: next.length ? next : [roleKey] }
    })
  }

  if (!allowed) {
    return (
      <p className="p-6 text-muted-foreground">
        {loading ? 'Loading...' : 'Super Admin access required.'}
      </p>
    )
  }

  const activeCampaignRecord = campaigns.find((c) => c._id === form.id)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Partner Wishes & Campaigns
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Schedule countdown banners, full-day celebration wishes (Web & Mobile), and branded partner emails.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const p = buildNewYear2027Preset()
              setForm(p)
              setHighlightsText(p.highlights.join('\n'))
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New Campaign
          </Button>
          <Button variant="secondary" onClick={applyPreset}>
            <Wand2 className="w-4 h-4 mr-1.5" />
            Load New Year 2027 Preset
          </Button>
        </div>
      </div>

      {campaigns.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {campaigns.map((c) => (
            <div
              key={c._id}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                form.id === c._id
                  ? 'border-primary bg-primary/10 text-primary font-semibold'
                  : 'border-border bg-card hover:bg-muted/60'
              }`}
              onClick={() => loadIntoForm(c)}
            >
              <span>{c.title}</span>
              <Badge variant={c.isActive ? 'default' : 'secondary'} className="text-[10px]">
                {c.isActive ? 'Active' : 'Paused'}
              </Badge>
              {canDelete && (
                <button
                  type="button"
                  aria-label="Delete campaign"
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleDelete(c._id)
                  }}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr] items-start">
        <Card>
          <CardHeader>
            <CardTitle>Campaign & Schedule Settings (IST)</CardTitle>
            <CardDescription>
              Before Target Time: shows live countdown. From Target Time until End Time: shows full-day festive wish. After End Time: auto-hides.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-semibold">Campaign Active</p>
                <p className="text-xs text-muted-foreground">
                  Show banner on Partner Web & Mobile dashboards within the date window
                </p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((p) => ({ ...p, isActive: v }))}
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Visible From (IST)</Label>
                <Input
                  type="datetime-local"
                  value={form.visibleFromIst}
                  onChange={(e) => setForm((p) => ({ ...p, visibleFromIst: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Countdown Ends / Wish Starts (IST)</Label>
                <Input
                  type="datetime-local"
                  value={form.countdownTargetIst}
                  onChange={(e) => setForm((p) => ({ ...p, countdownTargetIst: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Auto-Hide After (IST)</Label>
                <Input
                  type="datetime-local"
                  value={form.visibleUntilIst}
                  onChange={(e) => setForm((p) => ({ ...p, visibleUntilIst: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Wish Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Subtitle Badge</Label>
                <Input
                  value={form.subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Countdown Heading (31 Dec)</Label>
                <Input
                  value={form.countdownTitle}
                  onChange={(e) => setForm((p) => ({ ...p, countdownTitle: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Countdown Subtitle</Label>
                <Input
                  value={form.countdownSubtitle}
                  onChange={(e) => setForm((p) => ({ ...p, countdownSubtitle: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Banner Image URL (S3 / Public HTTPS URL for Email & App)</Label>
              <div className="flex gap-2">
                <Input
                  value={form.bannerUrl}
                  onChange={(e) => setForm((p) => ({ ...p, bannerUrl: e.target.value }))}
                  placeholder="https://..."
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploadingBanner}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploadingBanner ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4 mr-1.5" />
                  )}
                  Upload
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Email Subject</Label>
              <Input
                value={form.emailSubject}
                onChange={(e) => setForm((p) => ({ ...p, emailSubject: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Intro Message (blank line creates paragraph)</Label>
              <Textarea
                rows={4}
                value={form.introText}
                onChange={(e) => setForm((p) => ({ ...p, introText: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Section Heading</Label>
              <Input
                value={form.sectionHeading}
                onChange={(e) => setForm((p) => ({ ...p, sectionHeading: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Highlight Bullets (one per line)</Label>
              <Textarea
                rows={4}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3 space-y-1.5">
                <Label className="text-xs">Closing Line</Label>
                <Input
                  value={form.closingText}
                  onChange={(e) => setForm((p) => ({ ...p, closingText: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Signature</Label>
                <Input
                  value={form.signature}
                  onChange={(e) => setForm((p) => ({ ...p, signature: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Hashtag</Label>
                <Input
                  value={form.hashtag}
                  onChange={(e) => setForm((p) => ({ ...p, hashtag: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Target Partners</Label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { key: 'aggregator_admin', label: 'Channel Partners' },
                    { key: 'aggregator_member', label: 'Team Members' },
                  ].map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => toggleRole(r.key)}
                      className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                        form.targetRoles.includes(r.key)
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              <div className="text-xs text-muted-foreground">
                {activeCampaignRecord && (
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Emails sent: {activeCampaignRecord.emailSentCount} · Push/In-app: {activeCampaignRecord.pushSentCount}
                  </span>
                )}
              </div>
              <Button onClick={handleSave} disabled={upsertMutation.isPending}>
                {upsertMutation.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                Save & Publish Schedule
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Send className="w-4 h-4 text-primary" />
                Test & Send Broadcast
              </CardTitle>
              <CardDescription>
                {canSendMail
                  ? 'Always verify with a test email before broadcasting to all active Channel Partners.'
                  : 'Template edit mode: you can create and save templates, while sending emails & notifications is restricted to Super Admin.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!canSendMail ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  <p className="font-semibold">Sending Restricted (Super Admin Only)</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    You can edit and save the campaign banner, subject, body, and schedule using &ldquo;Save &amp; Publish Schedule&rdquo;. Test emails and partner broadcasts can only be triggered by the Super Admin.
                  </p>
                </div>
              ) : (
                <>
              <div className="rounded-xl border border-border p-3.5 space-y-3">
                <Label className="text-xs font-semibold">1. Send Test Email First</Label>
                <div className="grid sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="Test email (e.g. ceo@...)"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                  />
                  <Input
                    placeholder="Recipient name (optional)"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                  />
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={testEmailMutation.isPending || upsertMutation.isPending}
                  onClick={handleSendTestEmail}
                >
                  {testEmailMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4 mr-1.5" />
                  )}
                  Save & Send Test Email
                </Button>
              </div>

              <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-3">
                <Label className="text-xs font-semibold">2. Broadcast to All Active Targeted Partners</Label>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary" /> Send Branded Email
                  </span>
                  <Switch checked={sendEmailFlag} onCheckedChange={setSendEmailFlag} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" /> Send In-App & Push Notification
                  </span>
                  <Switch checked={sendPushFlag} onCheckedChange={setSendPushFlag} />
                </div>
                <Button
                  className="w-full"
                  disabled={(!sendEmailFlag && !sendPushFlag) || broadcastMutation.isPending}
                  onClick={() => setConfirmBroadcastOpen(true)}
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  Send to All Active Partners
                </Button>
              </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Eye className="w-4 h-4 text-primary" />
                Live Email & Wish Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-border overflow-hidden bg-white text-slate-800 shadow-sm">
                {form.bannerUrl ? (
                  <img
                    src={form.bannerUrl}
                    alt={form.title}
                    className="w-full h-auto max-h-40 object-cover"
                  />
                ) : (
                  <div className="bg-gradient-to-r from-[#0F172A] to-[#1D4ED8] p-5 text-white text-center">
                    <p className="text-xs text-amber-300 font-semibold uppercase">{form.subtitle}</p>
                    <p className="text-xl font-bold mt-1">{form.title}</p>
                  </div>
                )}
                <div className="p-5 space-y-3 text-sm">
                  <p className="font-semibold">Dear {testName || 'Partner'},</p>
                  <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                    {form.introText}
                  </p>
                  {form.sectionHeading && (
                    <p className="text-base font-bold text-[#1565C0] pt-1">
                      {form.sectionHeading}
                    </p>
                  )}
                  {parsedHighlights.length > 0 && (
                    <div className="rounded-lg bg-[#F4F8FD] border border-[#E2ECF8] p-3.5 space-y-1.5">
                      {parsedHighlights.map((line, i) => (
                        <p key={i} className="font-medium text-slate-800">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                  {form.closingText && <p className="text-slate-600">{form.closingText}</p>}
                  <div className="pt-1">
                    <p className="text-slate-600">Warm regards,</p>
                    <p className="font-bold text-[#1565C0]">{form.signature || 'LendGrid'}</p>
                    {form.hashtag && (
                      <p className="text-xs italic font-bold text-[#1D4ED8]">{form.hashtag}</p>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5" />
                Countdown runs until {form.countdownTargetIst.replace('T', ' ')} IST, then wish displays until {form.visibleUntilIst.replace('T', ' ')} IST.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={confirmBroadcastOpen} onOpenChange={setConfirmBroadcastOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Partner Broadcast</DialogTitle>
            <DialogDescription>
              This will save the campaign and immediately send{' '}
              {[sendEmailFlag && 'emails', sendPushFlag && 'in-app + push notifications']
                .filter(Boolean)
                .join(' and ')}{' '}
              to all active partners matching {form.targetRoles.join(', ')}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmBroadcastOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBroadcast} disabled={broadcastMutation.isPending}>
              {broadcastMutation.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
              Confirm & Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
