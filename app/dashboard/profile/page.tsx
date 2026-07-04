import { redirect } from 'next/navigation'
import { saveBusinessProfile } from '@/app/dashboard/profile/actions'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

type BusinessProfile = {
  business_name: string | null
  industry: string | null
  country: string | null
  city: string | null
  target_customers: string | null
  brand_tone: string | null
  primary_language: string | null
  arabic_dialect: string | null
  whatsapp_number: string | null
  instagram_handle: string | null
  facebook_page: string | null
  business_description: string | null
}

const messageMap: Record<string, string> = {
  saved: 'Business profile saved. Future AI drafts will use this context.',
  'supabase-not-configured': 'Supabase is not configured yet.',
}

export default async function BusinessProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>
}) {
  const params = await searchParams
  const supabase = isSupabaseConfigured ? await createClient() : null
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } }

  if (isSupabaseConfigured && !user) {
    redirect('/login?next=/dashboard/profile')
  }

  const { data: profile } = supabase && user
    ? await supabase
        .from('business_profiles')
        .select(
          'business_name, industry, country, city, target_customers, brand_tone, primary_language, arabic_dialect, whatsapp_number, instagram_handle, facebook_page, business_description',
        )
        .eq('user_id', user.id)
        .maybeSingle()
    : { data: null }

  const businessProfile = profile as BusinessProfile | null
  const message = params.message ? messageMap[params.message] ?? params.message : null

  return (
    <DashboardShell userEmail={user?.email} activePath="/dashboard/profile">
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Task 1</Badge>
          <Badge variant="secondary">Business Profile</Badge>
        </div>
        <h1 className="text-balance font-heading text-3xl font-bold tracking-tight text-foreground">
          Teach the AI about your business
        </h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">
          This profile becomes the context for post generation, reply suggestions, weekly
          digest ideas, and future automations.
        </p>
      </section>

      {message && (
        <section className="rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
          {message}
        </section>
      )}

      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>Business details</CardTitle>
          <CardDescription>
            Keep it simple. You can refine this later as the dashboard grows.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={saveBusinessProfile} className="grid gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" name="business_name" defaultValue={businessProfile?.business_name} placeholder="Layla Beauty Salon" />
              <Field label="Industry" name="industry" defaultValue={businessProfile?.industry} placeholder="Beauty salon, restaurant, retail..." />
              <Field label="Country" name="country" defaultValue={businessProfile?.country} placeholder="Tunisia" />
              <Field label="City" name="city" defaultValue={businessProfile?.city} placeholder="Tunis" />
              <Field label="WhatsApp number" name="whatsapp_number" defaultValue={businessProfile?.whatsapp_number} placeholder="+216..." />
              <Field label="Instagram handle" name="instagram_handle" defaultValue={businessProfile?.instagram_handle} placeholder="@yourbusiness" />
              <Field label="Facebook page" name="facebook_page" defaultValue={businessProfile?.facebook_page} placeholder="facebook.com/yourpage" />
              <SelectField
                label="Primary language"
                name="primary_language"
                defaultValue={businessProfile?.primary_language ?? 'ar'}
                options={[
                  ['ar', 'Arabic'],
                  ['en', 'English'],
                  ['fr', 'French'],
                ]}
              />
              <SelectField
                label="Arabic dialect"
                name="arabic_dialect"
                defaultValue={businessProfile?.arabic_dialect ?? 'maghrebi'}
                options={[
                  ['maghrebi', 'Maghrebi'],
                  ['egyptian', 'Egyptian'],
                  ['khaleeji', 'Khaleeji'],
                  ['levantine', 'Levantine'],
                  ['msa', 'Modern Standard Arabic'],
                ]}
              />
              <SelectField
                label="Brand tone"
                name="brand_tone"
                defaultValue={businessProfile?.brand_tone ?? 'friendly'}
                options={[
                  ['friendly', 'Friendly'],
                  ['professional', 'Professional'],
                  ['luxury', 'Luxury'],
                  ['playful', 'Playful'],
                  ['persuasive', 'Persuasive'],
                ]}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="target_customers">Target customers</Label>
              <Textarea
                id="target_customers"
                name="target_customers"
                defaultValue={businessProfile?.target_customers ?? ''}
                placeholder="Busy professionals, young parents, local shoppers, tourists..."
                className="min-h-24"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="business_description">Business description</Label>
              <Textarea
                id="business_description"
                name="business_description"
                defaultValue={businessProfile?.business_description ?? ''}
                placeholder="What do you sell, what makes you different, and what should customers remember?"
                className="min-h-32"
              />
            </div>

            <Button type="submit" className="w-fit">
              Save profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  )
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string
  name: string
  defaultValue?: string | null
  placeholder?: string
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue ?? ''} placeholder={placeholder} />
    </div>
  )
}

function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string
  name: string
  defaultValue: string
  options: [string, string][]
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}
