import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Plus, Filter, Package, AlertTriangle, CheckCircle, Wrench } from "lucide-react";
import { mockEquipment } from "@/lib/mock-data";

export default function Equipment() {
  const [searchQuery, setSearchQuery] = useState("");

  const getStatusColor = (status: string) => {
    switch (status) {
      case "operational":
        return "bg-green-50 text-green-700 border-green-200";
      case "maintenance":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "offline":
        return "bg-red-50 text-red-700 border-red-200";
      case "ready":
        return "bg-slate-50 text-navy-900 border-slate-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "operational":
        return <CheckCircle className="w-4 h-4" />;
      case "maintenance":
        return <Wrench className="w-4 h-4" />;
      case "offline":
        return <AlertTriangle className="w-4 h-4" />;
      case "ready":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Package className="w-4 h-4" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "cardiac":
        return "❤️";
      case "respiratory":
        return "🫁";
      case "diagnostic":
        return "📊";
      case "transport":
        return "🚑";
      default:
        return "📦";
    }
  };

  const filteredEquipment = mockEquipment.filter(equipment =>
    equipment.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    equipment.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    equipment.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Equipment Management</h1>
          <p className="text-gray-600">Monitor and manage medical equipment inventory in Recap</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Equipment
        </Button>
      </div>

      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search equipment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>
          <Button variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEquipment.map((equipment) => (
          <Card key={equipment.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center">
                  <span className="text-2xl mr-2">{getTypeIcon(equipment.type)}</span>
                  {equipment.name}
                </CardTitle>
                <Badge className={getStatusColor(equipment.status)}>
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(equipment.status)}
                    <span>{equipment.status.toUpperCase()}</span>
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Available Units</span>
                  <span className="text-lg font-semibold text-gray-900">
                    {equipment.unitsAvailable} / {equipment.unitsTotal}
                  </span>
                </div>
                
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${
                      equipment.status === 'operational' || equipment.status === 'ready' 
                        ? 'bg-green-500' 
                        : equipment.status === 'maintenance' 
                        ? 'bg-yellow-500' 
                        : 'bg-red-500'
                    }`}
                    style={{ 
                      width: `${(equipment.unitsAvailable! / equipment.unitsTotal!) * 100}%` 
                    }}
                  ></div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">Type</span>
                    <span className="text-xs font-medium text-gray-900">
                      {equipment.type.charAt(0).toUpperCase() + equipment.type.slice(1)}
                    </span>
                  </div>
                  {equipment.location && (
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Location</span>
                      <span className="text-xs font-medium text-gray-900">{equipment.location}</span>
                    </div>
                  )}
                </div>

                <div className="flex space-x-2 pt-3">
                  <Button variant="outline" size="sm" className="flex-1">
                    View Details
                  </Button>
                  {equipment.status === 'maintenance' && (
                    <Button variant="default" size="sm" className="flex-1">
                      Schedule Service
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredEquipment.length === 0 && (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No equipment found</h3>
          <p className="text-gray-500">Try adjusting your search criteria or add new equipment.</p>
        </div>
      )}
    </div>
  );
}
