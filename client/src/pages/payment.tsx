import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { Home } from "lucide-react";

export default function Payment() {
  const [, setLocation] = useLocation();
  const [paymentMethod, setPaymentMethod] = useState("credit-card");
  const [promoCode, setPromoCode] = useState("");

  const handlePayNow = () => {
    // Navigate to payment details form
    setLocation("/payment-details");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <Home className="h-6 w-6 text-blue-600" />
            <span className="text-xl font-semibold text-gray-900">Clinical Shift Tracker</span>
          </div>
          <div className="flex items-center space-x-6">
            <button className="text-gray-600 hover:text-gray-900">Dashboard</button>
            <button className="text-gray-600 hover:text-gray-900">Shifts</button>
            <button className="text-gray-600 hover:text-gray-900">Skills</button>
            <button className="text-gray-600 hover:text-gray-900">Settings</button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto py-8 px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Payment Details - Left Column */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-gray-900">Payment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Current Balance */}
                <div className="flex justify-between items-center py-3 border-b">
                  <span className="text-gray-700 font-medium">Current Balance</span>
                  <span className="text-2xl font-bold text-blue-600">$50.00</span>
                </div>

                {/* Items */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Items</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-medium text-gray-900">EMT Skills and Shift Tracking</div>
                        <div className="text-sm text-gray-600">Scheduling</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">$50.00</div>
                        <div className="text-sm text-gray-500">$60.00 (FREE)</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Promo Code */}
                <div className="space-y-2">
                  <Label htmlFor="promo-code" className="text-gray-700 font-medium">Promo Code</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="promo-code"
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      className="flex-1"
                    />
                    <Button variant="outline" className="px-4">
                      Apply
                    </Button>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Payment Method</h3>
                  <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="credit-card" id="credit-card" />
                      <Label htmlFor="credit-card" className="font-medium">Credit Card</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="paypal" id="paypal" />
                      <Label htmlFor="paypal" className="font-medium">PayPal</Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Pay Now Button */}
                <Button 
                  onClick={handlePayNow}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 text-lg font-semibold mt-8"
                >
                  Pay Now
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Payment Tips */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">Payment Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• Ensure your card has sufficient balance.</li>
                  <li>• Double-check your payment details.</li>
                  <li>• Contact support if you encounter issues.</li>
                </ul>
              </CardContent>
            </Card>

            {/* Contact Support */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">Contact Support</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-sm text-gray-600">Email:</div>
                  <div className="text-sm font-medium text-gray-900">support@clinicalshifttracker.com</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Phone:</div>
                  <div className="text-sm font-medium text-gray-900">+1-800-555-0199</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}