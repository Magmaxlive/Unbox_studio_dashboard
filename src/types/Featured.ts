import type { BlogCoverImage } from "./Blogs";

export interface FeaturedVideo {
    id : string;
    title : string;
    slug : string;
    status : string;
    contributor_name : string;
    thumbnail : BlogCoverImage | null;
    published_at : string | null;
    is_featured : boolean;
    featured_order : number;
    featured_until : string | null;
    // its end date has passed: no longer on the home page
    is_expired : boolean;
}

export interface FeaturedState {
    // every featured video, in order (expired ones too)
    featured : FeaturedVideo[];
    // what the home page shows right now: featured first, then the latest
    home : FeaturedVideo[];
    home_count : number;
}
