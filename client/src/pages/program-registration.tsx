import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Building2, GraduationCap, Users, MapPin, Phone, Mail } from "lucide-react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import recapLogoPath from "@assets/Recap Logo_1754411365222.png";

const programRegistrationSchema = z.object({
  // Program Information
  institutionName: z.string().min(1, "Institution name is required"),
  programType: z.enum(["community_college", "technical_school", "hospital_based", "fire_department", "private_training", "other"]),
  
  // Contact Information
  primaryContactName: z.string().min(1, "Primary contact name is required"),
  primaryContactTitle: z.string().min(1, "Primary contact title is required"),
  primaryContactEmail: z.string().email("Valid email address is required"),
  primaryContactPhone: z.string().min(1, "Phone number is required"),
  
  // Address Information
  streetAddress: z.string().min(1, "Street address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().min(1, "ZIP code is required"),
  
  // Program Details
  certificationLevels: z.array(z.enum(["emr", "emt", "aemt", "paramedic"])).min(1, "At least one certification level is required"),
});

type ProgramRegistrationData = z.infer<typeof programRegistrationSchema>;

const programTypes = [
  { value: "community_college", label: "Community College" },
  { value: "technical_school", label: "Technical School" },
  { value: "hospital_based", label: "Hospital-Based Program" },
  { value: "fire_department", label: "Fire Department" },
  { value: "private_training", label: "Private Training Institution" },
  { value: "other", label: "Other" }
];

const certificationOptions = [
  { value: "emr", label: "EMR (Emergency Medical Responder)" },
  { value: "emt", label: "EMT (Emergency Medical Technician)" },
  { value: "aemt", label: "AEMT (Advanced Emergency Medical Technician)" },
  { value: "paramedic", label: "Paramedic" }
];

export default function ProgramRegistration() {
  const { toast } = useToast();
  
  // Check if user came from admin portal login - in production this should be more robust
  const referrer = document.referrer;
  const isValidAccess = referrer.includes('admin') || window.location.search.includes('source=admin') || !import.meta.env.PROD;
  
  // Redirect if accessed inappropriately (except in development)
  if (import.meta.env.PROD && !isValidAccess) {
    window.location.href = '/';
    return null;
  }
  
  const form = useForm<ProgramRegistrationData>({
    resolver: zodResolver(programRegistrationSchema),
    defaultValues: {
      institutionName: "",
      programType: "community_college",
      primaryContactName: "",
      primaryContactTitle: "",
      primaryContactEmail: "",
      primaryContactPhone: "",
      streetAddress: "",
      city: "",
      state: "",
      zipCode: "",
      certificationLevels: [],
    },
  });

  const submitRegistration = useMutation({
    mutationFn: async (data: ProgramRegistrationData) => {
      const response = await fetch("/api/program-registration", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Failed to submit program registration");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Registration Submitted",
        description: "Your program registration has been submitted successfully. We'll contact you within 2 business days."
      });
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Registration Failed",
        description: `Failed to submit registration: ${error.message}`,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: ProgramRegistrationData) => {
    submitRegistration.mutate(data);
  };

  const handleCertificationLevelChange = (level: string, checked: boolean) => {
    const currentLevels = form.getValues("certificationLevels") || [];
    let newLevels;
    
    if (checked) {
      newLevels = [...currentLevels, level as any];
    } else {
      newLevels = currentLevels.filter(l => l !== level);
    }
    
    form.setValue("certificationLevels", newLevels);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <img 
                src={recapLogoPath} 
                alt="Recap Logo" 
                className="w-12 h-12 object-contain"
              />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Program Registration</h1>
                <p className="text-gray-600">Register your EMS training program with Recap</p>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Login
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            
            {/* Program Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="w-5 h-5 mr-2" />
                  Program Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="institutionName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Metro Community College" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="programType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Program Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select program type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {programTypes.map(type => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Primary Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="primaryContactName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instructor Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Dr. Sarah Johnson" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="primaryContactTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title/Position *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Program Director" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="primaryContactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address *</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" placeholder="sarah.johnson@example.edu" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="primaryContactPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="(555) 123-4567" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Program Location
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="streetAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Street Address *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="123 Main Street" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Springfield" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="IL" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="zipCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ZIP Code *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="62701" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Program Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <GraduationCap className="w-5 h-5 mr-2" />
                  Program Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="certificationLevels"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certification Levels Offered *</FormLabel>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                        {certificationOptions.map((cert) => (
                          <div key={cert.value} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={cert.value}
                              checked={field.value?.includes(cert.value as any) || false}
                              onChange={(e) => handleCertificationLevelChange(cert.value, e.target.checked)}
                              className="rounded border-gray-300"
                            />
                            <label htmlFor={cert.value} className="text-sm">
                              {cert.label}
                            </label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />


              </CardContent>
            </Card>



            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Link href="/">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button 
                type="submit" 
                disabled={submitRegistration.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {submitRegistration.isPending ? "Submitting..." : "Submit Registration"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}