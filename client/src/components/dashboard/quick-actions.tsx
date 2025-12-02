import { Button } from "@/components/ui/button";
import { Plus, ClipboardList, TestTube, Wrench, ChevronRight } from "lucide-react";

export default function QuickActions() {
  const actions = [
    {
      icon: Plus,
      label: "New Patient",
      color: "text-blue-600",
      onClick: () => console.log("New Patient")
    },
    {
      icon: ClipboardList,
      label: "Clinical Form",
      color: "text-green-600",
      onClick: () => console.log("Clinical Form")
    },
    {
      icon: TestTube,
      label: "Lab Order",
      color: "text-purple-600",
      onClick: () => console.log("Lab Order")
    },
    {
      icon: Wrench,
      label: "Equipment Check",
      color: "text-yellow-600",
      onClick: () => console.log("Equipment Check")
    }
  ];

  return (
    <div className="surface-elevated rounded-xl p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
      <div className="space-y-3">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Button
              key={index}
              variant="outline"
              className="w-full justify-between h-auto p-3"
              onClick={action.onClick}
            >
              <div className="flex items-center space-x-3">
                <Icon className="w-5 h-5 text-primary" />
                <span className="font-medium text-foreground">{action.label}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
          );
        })}
      </div>
    </div>
  );
}
