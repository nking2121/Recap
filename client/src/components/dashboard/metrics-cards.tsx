import { Users, TestTube, AlertTriangle, Package, TrendingUp, Clock, TriangleAlert, CheckCircle } from "lucide-react";

export default function MetricsCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div className="surface-elevated rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Active Patients</p>
            <p className="text-3xl font-bold text-foreground">24</p>
            <p className="text-sm accent-text font-medium mt-1 flex items-center">
              <TrendingUp className="w-4 h-4 mr-1" />
              12% from yesterday
            </p>
          </div>
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
            <Users className="text-primary w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="surface-elevated rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Pending Labs</p>
            <p className="text-3xl font-bold text-foreground">8</p>
            <p className="text-sm text-warning font-medium mt-1 flex items-center">
              <Clock className="w-4 h-4 mr-1" />
              3 urgent
            </p>
          </div>
          <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
            <TestTube className="text-warning w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="surface-elevated rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Critical Alerts</p>
            <p className="text-3xl font-bold text-foreground">2</p>
            <p className="text-sm text-destructive font-medium mt-1 flex items-center">
              <TriangleAlert className="w-4 h-4 mr-1" />
              Immediate attention
            </p>
          </div>
          <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
            <AlertTriangle className="text-destructive w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="surface-elevated rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Equipment Status</p>
            <p className="text-3xl font-bold text-foreground">96%</p>
            <p className="text-sm accent-text font-medium mt-1 flex items-center">
              <CheckCircle className="w-4 h-4 mr-1" />
              All systems operational
            </p>
          </div>
          <div className="w-12 h-12 accent-subtle rounded-lg flex items-center justify-center">
            <Package className="accent-color w-6 h-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
