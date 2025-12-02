import { CheckCircle, Mail, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function RegistrationSuccess() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center pb-6">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-600" />
          </div>
          <CardTitle className="text-2xl text-green-600">Registration Submitted Successfully!</CardTitle>
          <CardDescription className="text-lg mt-2">
            Thank you for completing your student registration for the EMS training program.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900">Email Confirmation</h3>
                <p className="text-blue-700 text-sm mt-1">
                  A confirmation email has been sent to your registered email address with your registration details.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-yellow-900">What Happens Next?</h3>
                <div className="text-yellow-700 text-sm mt-1 space-y-1">
                  <p>• Your registration will be reviewed by our admissions team</p>
                  <p>• You will receive notification of your acceptance status within 5-7 business days</p>
                  <p>• If accepted, you'll receive program details and next steps</p>
                  <p>• Background check and drug screening will be scheduled upon acceptance</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-medium mb-3">Important Information:</h3>
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>Registration ID:</strong> You will find your registration ID in the confirmation email</p>
              <p><strong>Questions?</strong> Contact our admissions office at admissions@emsacademy.edu or (555) 123-4567</p>
              <p><strong>Document Preparation:</strong> Begin gathering required documents for enrollment if accepted</p>
            </div>
          </div>

          <div className="flex justify-center pt-4">
            <Button 
              onClick={() => window.location.href = '/'}
              size="lg"
              data-testid="button-return-home"
            >
              Return to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}