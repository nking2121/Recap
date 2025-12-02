import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Settings, User, Users, Shield, ChevronDown, ChevronUp } from "lucide-react";

export default function DevPortalSwitcher() {
  const [, setLocation] = useLocation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentLocation] = useLocation();

  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }

  const portals = [
    { name: "Login Page", path: "/", icon: Settings, color: "bg-gray-600" },
    { name: "Student Portal", path: "/student", icon: User, color: "bg-blue-600" },
    { name: "Instructor Portal", path: "/instructor", icon: Users, color: "bg-green-600" },
    { name: "Admin Portal", path: "/admin", icon: Shield, color: "bg-purple-600" },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className="bg-white border shadow-lg">
        <CardContent className="p-2">
          <div className="flex items-center space-x-2 mb-2">
            <Settings className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Dev Portal Switcher</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-6 w-6 p-0"
            >
              {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </Button>
          </div>
          
          {isExpanded && (
            <div className="space-y-1">
              {portals.map((portal) => {
                const IconComponent = portal.icon;
                const isActive = currentLocation === portal.path;
                
                return (
                  <Button
                    key={portal.path}
                    variant={isActive ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setLocation(portal.path)}
                    className={`w-full justify-start text-xs ${
                      isActive ? `${portal.color} hover:${portal.color}/90` : ""
                    }`}
                  >
                    <IconComponent className="h-3 w-3 mr-2" />
                    {portal.name}
                  </Button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}