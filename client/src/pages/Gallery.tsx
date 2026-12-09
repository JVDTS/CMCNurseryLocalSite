import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Image, Calendar, MapPin, Search, ArrowLeft } from 'lucide-react';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { fadeUp, staggerContainer, childFadeIn } from '@/lib/animations';

// Types for gallery images from server
interface GalleryImage {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  nurseryId: number;
  createdAt: string;
}

interface NurseryLocation {
  id: number;
  name: string;
  location: string;
}


// Full class names so Tailwind can detect them
const NURSERY_THEMES: Record<string, { card: string; title: string; link: string; heading: string }> = {
  hayes: {
    card: 'bg-sky-50 border-t-8 border-sky-500',
    title: 'text-sky-700',
    link: 'text-sky-600',
    heading: 'text-sky-700 border-sky-500',
  },
  uxbridge: {
    card: 'bg-emerald-50 border-t-8 border-emerald-500',
    title: 'text-emerald-700',
    link: 'text-emerald-600',
    heading: 'text-emerald-700 border-emerald-500',
  },
  hounslow: {
    card: 'bg-orange-50 border-t-8 border-orange-500',
    title: 'text-orange-700',
    link: 'text-orange-600',
    heading: 'text-orange-700 border-orange-500',
  },
};

export default function GalleryPage() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  // Key of the nursery whose photos are open; null shows the nursery list
  const [activeNursery, setActiveNursery] = useState<string | null>(null);

  // Fetch nursery locations
  const { data: nurseries = [] } = useQuery<NurseryLocation[]>({
    queryKey: ['/api/nurseries'],
  });

  const hayesQuery = useQuery<{ images: GalleryImage[] }>({
    queryKey: ['/api/nurseries/hayes/gallery'],
  });

  const uxbridgeQuery = useQuery<{ images: GalleryImage[] }>({
    queryKey: ['/api/nurseries/uxbridge/gallery'],
  });

  const hounslowQuery = useQuery<{ images: GalleryImage[] }>({
    queryKey: ['/api/nurseries/hounslow/gallery'],
  });

  const groups = [
    { key: 'hayes', name: 'Hayes', query: hayesQuery },
    { key: 'uxbridge', name: 'Uxbridge', query: uxbridgeQuery },
    { key: 'hounslow', name: 'Hounslow', query: hounslowQuery },
  ].map((group) => ({
    key: group.key,
    name: group.name,
    theme: NURSERY_THEMES[group.key],
    isLoading: group.query.isLoading,
    // Most recent first
    images: [...(group.query.data?.images || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  }));

  const activeGroup = groups.find((group) => group.key === activeNursery) || null;

  const visibleImages = (activeGroup?.images || []).filter((image) => {
    const term = searchTerm.toLowerCase();
    return (
      term === '' ||
      image.title.toLowerCase().includes(term) ||
      (image.description && image.description.toLowerCase().includes(term))
    );
  });

  const openNursery = (key: string | null) => {
    setSearchTerm('');
    setActiveNursery(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Function to get nursery name from nurseryId
  const getNurseryName = (nurseryId: number) => {
    const nursery = nurseries.find(n => n.id === nurseryId);
    return nursery ? nursery.name : 'Unknown Nursery';
  };

  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      
      <main className="flex-1">
        {/* Hero Header */}
        <motion.section 
          className="pt-32 pb-16 bg-primary/10"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
        >
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <div className="bg-white rounded-full h-20 w-20 flex items-center justify-center shadow-md">
                <div className="text-primary text-3xl">
                  <Image />
                </div>
              </div>
              
              <div className="text-center md:text-left">
                <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">Our Gallery</h1>
                <p className="mt-2 text-muted-foreground text-lg max-w-2xl">
                  Explore moments captured at our nurseries showcasing events, activities, and the joy of learning
                </p>
              </div>
            </div>
          </div>
        </motion.section>
        
        {/* Gallery Content */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <motion.div
              ref={ref}
              variants={staggerContainer}
              initial="hidden"
              animate={inView ? "visible" : "hidden"}
            >
              {!activeGroup ? (
                // Nursery groups
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {groups.map((group) => (
                    <motion.button
                      type="button"
                      key={group.key}
                      variants={childFadeIn}
                      onClick={() => openNursery(group.key)}
                      className={`group text-left rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${group.theme.card}`}
                    >
                      <div className={`relative aspect-[4/3] overflow-hidden bg-muted ${group.isLoading ? 'animate-pulse' : ''}`}>
                        {group.images[0] ? (
                          <img
                            src={group.images[0].imageUrl}
                            alt={`${group.name} nursery`}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Image className="w-10 h-10 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="p-5 flex items-center justify-between">
                        <div>
                          <h2 className={`font-heading font-bold text-2xl ${group.theme.title}`}>{group.name}</h2>
                          <p className="text-sm text-muted-foreground mt-1">
                            {group.isLoading
                              ? 'Loading...'
                              : `${group.images.length} ${group.images.length === 1 ? 'photo' : 'photos'}`}
                          </p>
                        </div>
                        <span className={`font-medium text-sm ${group.theme.link}`}>View photos &rarr;</span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                // Photos for the selected nursery
                <div>
                  <Button variant="ghost" className="mb-4 -ml-3" onClick={() => openNursery(null)}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    All nurseries
                  </Button>
                  <div className={`flex flex-col md:flex-row gap-4 justify-between md:items-center mb-8 pb-4 border-b-4 ${activeGroup.theme.heading}`}>
                    <h2 className="text-2xl md:text-3xl font-heading font-bold">
                      {activeGroup.name}
                    </h2>
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder={`Search ${activeGroup.name} photos...`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  {activeGroup.isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <div
                          key={`skeleton-${index}`}
                          className="bg-muted rounded-lg overflow-hidden h-[300px] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : visibleImages.length === 0 ? (
                    <div className="py-16 text-center">
                      <div className="mb-4 mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                        <Image className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <h3 className="text-xl font-medium">No gallery images found</h3>
                      <p className="text-muted-foreground mt-2">
                        {searchTerm
                          ? "Try changing your search."
                          : "Check back soon as we update our gallery with new images."}
                      </p>
                    </div>
                  ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleImages.map((image) => (
                  <motion.div 
                    key={image.id} 
                    variants={childFadeIn}
                    className="group bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300"
                    onClick={() => setSelectedImage(image)}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img 
                        src={image.imageUrl} 
                        alt={image.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <Button
                        size="sm"
                        variant="secondary"
                        className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedImage(image);
                        }}
                      >
                        View
                      </Button>
                    </div>
                    <div className="p-4">
                      <h3 className="font-heading font-semibold text-lg mb-1 text-foreground line-clamp-1">{image.title}</h3>
                      {image.description && (
                        <p className="text-muted-foreground text-sm line-clamp-2 mb-3">{image.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span>{getNurseryName(image.nurseryId)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(image.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
                </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </section>
      </main>
      
      {/* Image Viewer Dialog */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl">
          {selectedImage && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-heading">{selectedImage.title}</DialogTitle>
                {selectedImage.description && (
                  <DialogDescription className="text-sm md:text-base mt-2">
                    {selectedImage.description}
                  </DialogDescription>
                )}
              </DialogHeader>
              
              <div className="mt-2 h-full w-full max-h-[70vh] overflow-hidden rounded-md bg-muted">
                <img 
                  src={selectedImage.imageUrl} 
                  alt={selectedImage.title}
                  className="w-full h-full object-contain"
                />
              </div>
              
              <div className="flex items-center justify-between text-sm text-muted-foreground mt-2">
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{getNurseryName(selectedImage.nurseryId)}</span>
                </div>
                
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(selectedImage.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
}