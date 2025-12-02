import { AlertTriangle, Clock, Info } from "lucide-react";
import { mockAlerts } from "@/lib/mock-data";

export default function AlertsPanel() {
  const getAlertIcon = (type: string) => {
    switch (type) {
      case "critical":
        return AlertTriangle;
      case "maintenance":
        return Clock;
      default:
        return Info;
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "bg-destructive/10 border-destructive text-destructive";
      case "medium":
        return "bg-warning/10 border-warning text-warning";
      default:
        return "bg-primary/10 border-primary text-primary";
    }
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diff < 1) return "Just now";
    if (diff < 60) return `${diff} minutes ago`;
    
    const hours = Math.floor(diff / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <div className="surface-elevated rounded-xl p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Recent Alerts</h3>
      <div className="space-y-4">
        {mockAlerts.map((alert) => {
          const Icon = getAlertIcon(alert.type);
          const colorClass = getAlertColor(alert.severity);
          
          return (
            <div key={alert.id} className={`flex items-start space-x-3 p-3 border rounded-lg ${colorClass}`}>
              <Icon className="w-4 h-4 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{alert.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{alert.description}</p>
                <p className="text-xs text-muted-foreground/70 mt-1">{getTimeAgo(alert.createdAt)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
