import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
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
          <TabsTrigger value="academic">Academic</TabsTrigger>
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
                <Input id="school-name" defaultValue="Spy Campus Public School" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-tagline">Tagline</Label>
                <Input id="school-tagline" defaultValue="Excellence in Education" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-email">Contact Email</Label>
                <Input id="school-email" defaultValue="admin@spycampus.edu.in" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="school-phone">Contact Phone</Label>
                <Input id="school-phone" defaultValue="9876543210" />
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
              <CardTitle>Academic Year</CardTitle>
              <CardDescription>Set the currently active academic year and grading scheme.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ac-year">Current Academic Year</Label>
                <Input id="ac-year" defaultValue="2025-26" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pass-mark">Minimum Passing Marks (%)</Label>
                <Input id="pass-mark" type="number" defaultValue={33} />
              </div>
              <div className="sm:col-span-2">
                <Button variant="primary" onClick={() => toast({ title: "Settings saved", variant: "success" })}>
                  Save Changes
                </Button>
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
