import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, RotateCcw } from "lucide-react";
import { Link } from "wouter";

export default function ManageParamedicRequirements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch OEMS requirements from the database
  const { data: dbRequirements, isLoading } = useQuery({
    queryKey: ['/api/paramedic-requirements'],
    queryFn: async () => {
      const response = await fetch('/api/paramedic-requirements');
      if (!response.ok) throw new Error('Failed to fetch requirements');
      return response.json();
    }
  });

  // State for editing requirements
  const [editingRequirements, setEditingRequirements] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  // Initialize editing state when requirements are loaded
  useEffect(() => {
    if (dbRequirements) {
      setEditingRequirements([...dbRequirements]);
    }
  }, [dbRequirements]);

  // Handle requirement updates
  const handleRequirementUpdate = (id: string, field: string, value: any) => {
    setEditingRequirements(prev => 
      prev.map(req => 
        req.id === id ? { ...req, [field]: value } : req
      )
    );
  };

  // Save all changes
  const saveChanges = async () => {
    try {
      const response = await fetch('/api/paramedic-requirements/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRequirements)
      });
      
      if (!response.ok) throw new Error('Failed to save changes');
      
      toast({
        title: "Success",
        description: "Requirements updated successfully",
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/paramedic-requirements'] });
      setIsEditing(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save requirements",
        variant: "destructive",
      });
    }
  };

  // Reset to original values
  const resetChanges = () => {
    setEditingRequirements([...dbRequirements]);
    setIsEditing(false);
  };

  // Seed OEMS requirements (for admin use)
  const seedOemsRequirements = async () => {
    try {
      const response = await fetch('/api/paramedic-requirements/seed-oems', {
        method: 'POST'
      });
      
      if (!response.ok) throw new Error('Failed to seed requirements');
      
      toast({
        title: "Success",
        description: "OEMS requirements seeded successfully",
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/paramedic-requirements'] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to seed OEMS requirements",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading requirements...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Enhanced Header Section */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg p-6 mb-8 border border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between mb-4">
          <Link href="/cohort-requirements">
            <Button variant="outline" size="sm" className="shadow-sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Cohort Requirements
            </Button>
          </Link>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={resetChanges} className="shadow-sm">
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
            <Button onClick={saveChanges} disabled={isEditing} className="bg-blue-600 hover:bg-blue-700 shadow-sm">
              <Save className="w-4 h-4 mr-2" />
              {isEditing ? "Saving..." : "Save Requirements"}
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Manage Paramedic Requirements
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">
            Set required totals for each paramedic training component
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Admin Actions */}
        <div className="bg-yellow-50 dark:bg-yellow-950 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-100">
                Admin Actions
              </h3>
              <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                Reset to OEMS defaults or seed fresh requirements
              </p>
            </div>
            <div className="flex space-x-3">
              <Button variant="outline" onClick={seedOemsRequirements} className="border-yellow-300 text-yellow-700 hover:bg-yellow-100">
                Seed OEMS Requirements
              </Button>
              <Button variant="outline" onClick={resetChanges} className="border-yellow-300 text-yellow-700 hover:bg-yellow-100">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset Changes
              </Button>
            </div>
          </div>
        </div>

        {/* Requirements by Category */}
        <div className="space-y-6">
          {editingRequirements && editingRequirements.length > 0 ? (
            // Group requirements by category
            Object.entries(
              editingRequirements.reduce((acc: Record<string, any[]>, req) => {
                if (!acc[req.category]) acc[req.category] = [];
                acc[req.category].push(req);
                return acc;
              }, {})
            ).map(([category, requirements]) => (
              <Card key={category} className="border-2 border-gray-200 dark:border-gray-700">
                <CardHeader className="bg-gray-50 dark:bg-gray-800">
                  <CardTitle className="flex items-center gap-2 text-lg capitalize">
                    {category.replace(/_/g, ' ')}
                    <span className="text-sm font-normal text-gray-500">
                      ({requirements.length} requirements)
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {requirements.map((req) => (
                      <div key={req.id} className="space-y-4 p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
                        <div className="space-y-3">
                          {/* Subcategory Name */}
                          <div>
                            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              {req.subcategory.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                            </Label>
                            {req.notes && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {req.notes}
                              </p>
                            )}
                          </div>

                          {/* Required Total */}
                          <div className="space-y-2">
                            <Label htmlFor={`total-${req.id}`}>Required Total</Label>
                            <Input
                              id={`total-${req.id}`}
                              type="number"
                              min="0"
                              value={req.requiredTotal}
                              onChange={(e) => handleRequirementUpdate(req.id, 'requiredTotal', parseInt(e.target.value) || 0)}
                              className="w-full"
                              disabled={req.isNSS}
                            />
                            {req.isNSS && (
                              <p className="text-xs text-orange-600 dark:text-orange-400">
                                Not State Specified (NSS)
                              </p>
                            )}
                          </div>

                          {/* Flags */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Not State Specified</Label>
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`nss-${req.id}`}
                                  checked={req.isNSS}
                                  onChange={(e) => handleRequirementUpdate(req.id, 'isNSS', e.target.checked)}
                                  className="rounded border-gray-300"
                                />
                                <Label htmlFor={`nss-${req.id}`} className="text-xs text-gray-600">
                                  NSS
                                </Label>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Success Rate Tracking</Label>
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`success-${req.id}`}
                                  checked={req.requiresSuccessRate}
                                  onChange={(e) => handleRequirementUpdate(req.id, 'requiresSuccessRate', e.target.checked)}
                                  className="rounded border-gray-300"
                                />
                                <Label htmlFor={`success-${req.id}`} className="text-xs text-gray-600">
                                  Required
                                </Label>
                              </div>
                            </div>
                          </div>

                          {/* Notes */}
                          <div className="space-y-2">
                            <Label htmlFor={`notes-${req.id}`}>Notes</Label>
                            <textarea
                              id={`notes-${req.id}`}
                              value={req.notes || ''}
                              onChange={(e) => handleRequirementUpdate(req.id, 'notes', e.target.value)}
                              className="w-full p-2 text-sm border border-gray-300 rounded-md resize-none"
                              rows={2}
                              placeholder="Additional notes about this requirement..."
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">
                No requirements found. Use the "Seed OEMS Requirements" button to populate the database.
              </p>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="flex justify-center pt-6">
          <Button 
            onClick={saveChanges} 
            disabled={!isEditing} 
            className="bg-blue-600 hover:bg-blue-700 px-8 py-3 text-lg shadow-lg"
          >
            <Save className="w-5 h-5 mr-2" />
            {isEditing ? "Saving Changes..." : "Save All Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}