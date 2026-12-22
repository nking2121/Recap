import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { PageSection } from "@/components/layout/color-page";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { insertSiteEvaluationSchema } from "@shared/schema";
import type { InsertSiteEvaluation } from "@shared/schema";
import { MapPin, MessageSquare, Star, Send, User } from "lucide-react";
import { SUBMIT_ON_DARK } from "@/components/layout/navy-theme";

interface SiteEvaluationFormProps {
  onSuccess?: () => void;
}

// Common clinical sites for EMS training
const CLINICAL_SITES = [
  "Regional Medical Center",
  "City General Hospital", 
  "Memorial Healthcare System",
  "St. Mary's Hospital",
  "University Medical Center",
  "Children's Hospital",
  "Emergency Department - Downtown",
  "Emergency Department - North Campus",
  "Critical Care Transport Unit",
  "Fire Department Station 1",
  "Fire Department Station 3",
  "Fire Department Station 7", 
  "AMR Ambulance Service",
  "Private EMS Service",
  "Flight Medicine Unit",
  "Urgent Care Center",
  "Trauma Center Level 1",
  "Cardiac Catheterization Lab",
  "Intensive Care Unit",
  "Emergency Room",
  "Surgical Suite",
  "Labor & Delivery",
  "Pediatric Emergency Department",
  "Skills Lab Room 101",
  "Simulation Lab Room 201", 
  "Airway Skills Lab",
  "Assessment Lab Room 150",
  "Medication Lab Room 105",
  "Other"
];

const rating = z.number({ required_error: "Choose a rating", invalid_type_error: "Choose a rating" }).int().min(1).max(5);

export default function SiteEvaluationForm({ onSuccess }: SiteEvaluationFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertSiteEvaluation>({
    resolver: zodResolver(insertSiteEvaluationSchema.extend({
      siteName: z.string().min(1, "Choose a site"),
      evaluatorName: z.string().trim().min(1, "Enter your name"),
      // Nothing is picked ahead of time, so every rating is a real answer
      overallRating: rating,
      learningOpportunities: rating,
      preceptorQuality: rating,
      equipmentQuality: rating,
      staffSupport: rating,
      clinicalExposure: rating,
      wouldRecommend: z.boolean({ required_error: "Choose Yes or No", invalid_type_error: "Choose Yes or No" }),
    })),
    defaultValues: {
      siteName: "",
      evaluatorName: "",
      evaluatorType: "student",
      overallRating: undefined,
      learningOpportunities: undefined,
      preceptorQuality: undefined,
      equipmentQuality: undefined,
      staffSupport: undefined,
      clinicalExposure: undefined,
      comments: "",
      recommendations: "",
      wouldRecommend: undefined,
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: InsertSiteEvaluation) => {
      return apiRequest("POST", "/api/site-evaluations", data);
    },
    onSuccess: () => {
      toast({
        title: "Site Evaluation Submitted",
        description: "Your site evaluation has been successfully recorded.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/site-evaluations"] });
      form.reset();
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertSiteEvaluation) => {
    submitMutation.mutate(data);
  };

  const RatingField = ({ name, label }: { name: keyof InsertSiteEvaluation, label: string }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="space-y-3">
          <FormLabel className="text-sm font-medium">{label}</FormLabel>
          <FormControl>
            <RadioGroup
              onValueChange={(value) => field.onChange(parseInt(value))}
              value={field.value?.toString() ?? ""}
              className="flex space-x-6"
            >
              {[1, 2, 3, 4, 5].map((rating) => (
                <div key={rating} className="flex items-center space-x-2">
                  <RadioGroupItem value={rating.toString()} id={`${name}-${rating}`} />
                  <Label htmlFor={`${name}-${rating}`} className="text-sm">
                    {rating}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </FormControl>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Poor</span>
            <span>Excellent</span>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Site Information */}
        <PageSection icon={MapPin} color="blue" title="Site Information">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="siteName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Site Name *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a clinical site" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CLINICAL_SITES.map((site) => (
                        <SelectItem key={site} value={site}>
                          {site}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PageSection>

        {/* Evaluator Information */}
        <PageSection icon={User} color="blue" title="Evaluator Information">
          <div className="grid grid-cols-1 gap-4">
            <FormField
              control={form.control}
              name="evaluatorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Your full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PageSection>

        {/* Evaluation Ratings */}
        <PageSection icon={Star} color="orange" title="Ratings" hint="1 = Poor, 5 = Excellent">
          <div className="space-y-6">
            <RatingField name="overallRating" label="Overall Site Rating" />
            <RatingField name="learningOpportunities" label="Quality of Learning Opportunities" />
            <RatingField name="preceptorQuality" label="Preceptor Knowledge & Teaching Ability" />
            <RatingField name="equipmentQuality" label="Equipment & Technology Available" />
            <RatingField name="staffSupport" label="Staff Support & Cooperation" />
            <RatingField name="clinicalExposure" label="Variety of Clinical Exposure" />
          </div>
        </PageSection>

        {/* Comments and Recommendations */}
        <PageSection icon={MessageSquare} color="purple" title="Additional Feedback" className="space-y-4">
          <FormField
            control={form.control}
            name="comments"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Comments & Observations</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Share specific experiences, challenges, or positive aspects..."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="recommendations"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Recommendations for Improvement</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Suggestions to enhance the clinical experience at this site..."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="wouldRecommend"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Would you recommend this site to other students?</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={(value) => field.onChange(value === "true")}
                    value={field.value?.toString() ?? ""}
                    className="flex space-x-6"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="true" id="recommend-yes" />
                      <Label htmlFor="recommend-yes">Yes</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="false" id="recommend-no" />
                      <Label htmlFor="recommend-no">No</Label>
                    </div>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </PageSection>

        <div className="flex gap-4">
          <Button
            type="submit"
            disabled={submitMutation.isPending}
            className={`flex-1 ${SUBMIT_ON_DARK}`}
          >
            {submitMutation.isPending ? (
              "Submitting..."
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Submit Evaluation
              </>
            )}
          </Button>
          
          <Button
            type="button"
            variant="outline"
            onClick={() => form.reset()}
            disabled={submitMutation.isPending}
          >
            Reset Form
          </Button>
        </div>
      </form>
    </Form>
  );
}