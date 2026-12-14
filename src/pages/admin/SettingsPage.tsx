import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Phone, MessageCircle, Mail } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useAdminLogo } from "@/hooks/useAdminLogo";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logoUrl } = useAdminLogo();
  const [notifyEmail, setNotifyEmail] = React.useState(true);
  const [notifySms, setNotifySms] = React.useState(false);

  return (
    <div>
      <PageHeader title="Settings" description="Configure school profile, academic year and system preferences." />

      <Tabs defaultValue="school">
        <TabsList>
          <TabsTrigger value="school">School Profile</TabsTrigger>
          <TabsTrigger value="academic">Contact Us</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="school">
          <Card>
            <CardHeader>
              <CardTitle>School Profile</CardTitle>
              <CardDescription>Basic information shown on the login page and reports.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-navy-100 bg-navy-50/50 p-4">
                <div className="flex items-center gap-3.5">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="School Logo"
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-14 rounded-lg object-contain bg-white border border-navy-200 p-1 shadow-xs"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-navy-100 text-navy-500">
                      <ShieldCheck className="h-7 w-7" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Institutional School Logo</p>
                    <p className="text-xs text-slate-500">
                      Displayed on salary receipts, fee receipts, marksheets, and dashboard.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => navigate("/admin/profile")}
                >
                  Manage Logo
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="school-name">School Name</Label>
                <Input id="school-name" placeholder="Enter school name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-tagline">Tagline</Label>
                <Input id="school-tagline" placeholder="Enter school tagline" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-email">Contact Email</Label>
                <Input id="school-email" placeholder="Enter contact email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-phone">Contact Phone</Label>
                <Input id="school-phone" placeholder="Enter contact phone" />
              </div>
              <div className="sm:col-span-2">
                <Button variant="primary" onClick={() => toast({ title: "Settings saved", variant: "success" })}>
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="academic">
          <Card>
            <CardHeader>
              <CardTitle>Contact Us</CardTitle>
              <CardDescription>Get in touch with Spy Max Tech Solution support and assistance.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded-xl border border-navy-100 bg-navy-50/40 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-royal-50 text-royal-600">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contact No</p>
                  <a
                    href="tel:8002003248"
                    className="mt-1 block font-mono text-sm font-bold text-navy-900 hover:text-royal-600 hover:underline"
                  >
                    8002003248
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-navy-100 bg-navy-50/40 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">WhatsApp No</p>
                  <a
                    href="https://wa.me/918002003248"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block font-mono text-sm font-bold text-navy-900 hover:text-emerald-600 hover:underline"
                  >
                    8002003248
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-navy-100 bg-navy-50/40 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-100 text-navy-700">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email Id</p>
                  <a
                    href="mailto:spymaxtechsolution@gmail.com"
                    className="mt-1 block break-all text-sm font-bold text-navy-900 hover:text-royal-600 hover:underline"
                  >
                    spymaxtechsolution@gmail.com
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose how the school communicates important updates.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-navy-100 p-4">
                <div>
                  <p className="text-sm font-medium text-navy-800">Email Notifications</p>
                  <p className="text-xs text-slate-500">Send fee, attendance and exam alerts via email.</p>
                </div>
                <Switch checked={notifyEmail} onCheckedChange={setNotifyEmail} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-navy-100 p-4">
                <div>
                  <p className="text-sm font-medium text-navy-800">SMS Notifications</p>
                  <p className="text-xs text-slate-500">Send urgent notices via SMS to registered parent numbers.</p>
                </div>
                <Switch checked={notifySms} onCheckedChange={setNotifySms} />
              </div>
              <Button variant="primary" onClick={() => toast({ title: "Preferences updated", variant: "success" })}>
                Save Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
