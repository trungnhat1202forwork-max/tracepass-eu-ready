import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useDemoMode } from "@/lib/tracepass/demo-mode";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMPANY } from "@/lib/tracepass/data";
import { useLang, setLang, useTranslations } from "@/lib/tracepass/i18n";

export const Route = createFileRoute("/cai-dat")({
  head: () => ({
    meta: [
      { title: "Cài đặt tổ chức | TRACEPASS" },
      {
        name: "description",
        content: "Thông tin doanh nghiệp, thị trường mục tiêu và tùy chọn cảnh báo trên TRACEPASS.",
      },
      { property: "og:title", content: "Cài đặt tổ chức | TRACEPASS" },
      {
        property: "og:description",
        content: "Thông tin doanh nghiệp, thị trường mục tiêu và tùy chọn cảnh báo.",
      },
    ],
  }),
  component: SettingsPage,
});

const PREFS_KEY="tracepass.demo.settings.v1";
type DemoSettings={companyName:string;taxCode:string;market:string;alerts:boolean[]};
const defaults:DemoSettings={
  companyName:COMPANY,taxCode:"0301234567",market:"EU",
  alerts:[true,true,true,false],
};
function SettingsPage() {
  const lang=useLang();
  const t=useTranslations();
  const isDemo=useDemoMode();
  const [settings,setSettings]=useState<DemoSettings>(defaults);
  useEffect(()=>{
    if(!isDemo)return;
    try{
      const stored=window.localStorage.getItem(PREFS_KEY);
      if(!stored)return;
      const value=JSON.parse(stored) as Partial<DemoSettings>;
      setSettings({
        companyName:typeof value.companyName==="string"?value.companyName:defaults.companyName,
        taxCode:typeof value.taxCode==="string"?value.taxCode:defaults.taxCode,
        market:value.market==="EU"?"EU":defaults.market,
        alerts:Array.isArray(value.alerts)&&value.alerts.length===4?
          value.alerts.map(Boolean):defaults.alerts,
      });
    }catch{ /* read-only browser storage: keep defaults without claiming save */ }
  },[isDemo]);
  function saveDemo(){
    try{
      if(!settings.companyName.trim())throw Error("missing organization name");
      window.localStorage.setItem(PREFS_KEY,JSON.stringify(settings));
      toast.success("Đã lưu tùy chọn bản demo trên trình duyệt này.");
    }catch{
      toast.error("Không thể lưu tùy chọn. Kiểm tra tên tổ chức và quyền lưu trữ của trình duyệt.");
    }
  }
  const alertRows=[t.settings.alertExpiring,t.settings.alertMissing,t.settings.alertDppReminder,t.settings.alertWeeklyReport];

  if(!isDemo)return <AppShell>
    <PageHeader title="Cài đặt tổ chức Cloud" description="Dữ liệu doanh nghiệp thật chỉ được quản lý sau khi xác thực và kiểm tra quyền."/>
    <div className="surface-card max-w-3xl p-6">
      <h2 className="text-lg font-semibold">Quản lý tổ chức theo Supabase Auth và phân quyền</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Trang cài đặt minh họa không lưu thông tin doanh nghiệp lên Cloud.
        Hãy mở workspace doanh nghiệp để tạo tổ chức, nhận lời mời và quản lý quyền.
      </p>
      <Link className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground" to="/hop-tac">
        Mở workspace doanh nghiệp thật
      </Link>
    </div>
  </AppShell>;

  return (
    <AppShell>
      <PageHeader title={t.settings.title} description={t.settings.description} />

      <div className="grid max-w-4xl gap-6">
        <div className="surface-card p-7">
          <h2 className="text-[19px] font-semibold">{t.settings.companyHeading}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tp-demo-company-name">{t.settings.companyName}</Label>
              <Input id="tp-demo-company-name" value={settings.companyName} onChange={(e)=>setSettings({...settings,companyName:e.target.value})} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tp-demo-tax-code">{t.settings.taxCode}</Label>
              <Input id="tp-demo-tax-code" value={settings.taxCode} onChange={(e)=>setSettings({...settings,taxCode:e.target.value})} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label>{t.settings.mainMarket}</Label>
              <Select value={settings.market} onValueChange={(market)=>setSettings({...settings,market})}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EU">EU</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.settings.language}</Label>
              <Select value={lang} onValueChange={(v) => setLang(v === "en" ? "en" : "vi")}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vi">{t.settings.languageVi}</SelectItem>
                  <SelectItem value="en">{t.settings.languageEn}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="surface-card p-7">
          <h2 className="text-[19px] font-semibold">{t.settings.alertsHeading}</h2>
          <div className="mt-5 space-y-4">
            {alertRows.map((label,index) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0"
              >
                <span className="text-[15px]">{label}</span>
                <Switch checked={settings.alerts[index]??false}
                  onCheckedChange={(checked)=>setSettings({
                    ...settings,alerts:settings.alerts.map((value,i)=>i===index?checked:value)
                  })} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <Button size="lg" className="h-11" onClick={saveDemo}>
            {t.settings.save}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
