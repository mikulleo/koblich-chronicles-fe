"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Tag, Chart, PaginatedResponse } from '@/lib/types';
import apiClient from '@/lib/api/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, SlidersHorizontal, Tag as TagIcon } from 'lucide-react';
import { Reveal, TickUp } from '@/components/ui/motion';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TagWithChartCount extends Tag {
  actualChartCount: number;
}

type TagCardProps = {
  tag: TagWithChartCount;
  onSelect: (tagId: string) => void;
};

const TagCard: React.FC<TagCardProps> = ({ tag, onSelect }) => {
  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <button
            onClick={() => onSelect(tag.id)}
            className="card-lift group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-card p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
              {tag.actualChartCount === 1 ? 'chart' : 'charts'}
            </span>
            <span className="mt-5 block text-4xl font-bold leading-none tracking-[-0.04em]">
              <TickUp text={String(tag.actualChartCount)} />
            </span>
            <span className="mt-2 block font-semibold leading-snug">{tag.name}</span>
            {/* the tag's colour draws in along the bottom edge on hover */}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100"
              style={{ backgroundColor: tag.color }}
            />
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-medium">{tag.name}</p>
          {tag.description && <p className="text-xs">{tag.description}</p>}
          <p className="text-xs mt-1">Click to view {tag.actualChartCount} charts</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export function TagsShowcase() {
  const router = useRouter();
  const [tagsWithCounts, setTagsWithCounts] = useState<TagWithChartCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'count'>('count');
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch all tags
        const tagsResponse = await apiClient.get('/tags', { params: { limit: 500 } });
        if (!tagsResponse.data || !tagsResponse.data.docs) {
          throw new Error('Failed to fetch tags data');
        }

        const tags: Tag[] = tagsResponse.data.docs;

        // Fetch all charts (with a high limit to get as many as possible)
        const chartsResponse = await apiClient.get('/charts', { params: { limit: 2000 } });
        if (!chartsResponse.data) {
          throw new Error('Failed to fetch charts data');
        }
        
        const charts: PaginatedResponse<Chart> = chartsResponse.data;
        
        // Count charts per tag
        const tagCounts: Record<string, number> = {};
        
        // Initialize counts for all tags to zero
        tags.forEach(tag => {
          tagCounts[tag.id] = 0;
        });
        
        // Count charts for each tag
        charts.docs.forEach(chart => {
          if (chart.tags && Array.isArray(chart.tags)) {
            chart.tags.forEach(tag => {
              // Handle both populated and non-populated tags
              const tagId = typeof tag === 'object' ? tag.id : tag;
              if (tagId && tagCounts[tagId] !== undefined) {
                tagCounts[tagId]++;
              }
            });
          }
        });
        
        // Combine tags with their actual chart counts
        const tagsWithActualCounts: TagWithChartCount[] = tags.map(tag => ({
          ...tag,
          actualChartCount: tagCounts[tag.id] || 0
        }));
        
        setTagsWithCounts(tagsWithActualCounts);
        setError(null);
      } catch (error) {
        console.error('Error fetching data:', error);
        setError(error instanceof Error ? error : new Error('Failed to fetch data'));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);
  
  // Handle tag selection
  const handleTagSelect = (tagId: string) => {
    // Navigate to charts page with tag filter applied
    router.push(`/charts?tags=${tagId}`);
  };
  
  // Filter and sort tags
  const filteredTags = tagsWithCounts
    .filter(tag => tag.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      } else { // sort by count
        return b.actualChartCount - a.actualChartCount; // descending order
      }
    });
  
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <Skeleton className="h-10 w-60" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-40 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-destructive/10 p-6 rounded-lg text-center">
        <h3 className="text-lg font-medium text-destructive mb-2">Error Loading Tags</h3>
        <p>{error.message}</p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Try Again
        </Button>
      </div>
    );
  }
  
  if (tagsWithCounts.length === 0) {
    return (
      <div className="bg-muted p-8 rounded-lg text-center">
        <TagIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No Tags Found</h3>
        <p className="text-muted-foreground mb-6">
          You haven&apos;t created any tags yet. Tags help you organize your charts.
        </p>
        <Button 
          onClick={() => router.push('/admin/collections/tags/create')}
        >
          Create Your First Tag
        </Button>
      </div>
    );
  }
  
  return (
    <div>
      {/* Filters and controls */}
      <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tags..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <Select
            value={sortBy}
            onValueChange={(value) => setSortBy(value as 'name' | 'count')}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="count">Sort by chart count</SelectItem>
              <SelectItem value="name">Sort by name</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Tag cards display */}
      {filteredTags.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {filteredTags.map((tag, i) => (
            <Reveal key={tag.id} delay={Math.min(i, 11) * 0.035} y={18} className="h-full">
              <TagCard tag={tag} onSelect={handleTagSelect} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="bg-muted p-8 rounded-lg text-center">
          <h3 className="text-lg font-medium mb-2">No matching tags</h3>
          <p className="text-muted-foreground">
            No tags match your search criteria.
          </p>
        </div>
      )}
    </div>
  );
}