"use client";

import { useState } from "react";
import clsx from "clsx";

type Image = {
  image_url: string;
};

export function ProductImageGallery({
  images,
  name,
}: {
  images: Image[];
  name: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  const activeImage = images[activeIndex]?.image_url;

  return (
    <div className="space-y-4">
      {/* Main image */}
      <div className="bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center">
        {activeImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeImage}
            alt={name}
            className="w-full h-[400px] object-cover"
          />
        ) : (
          <div className="text-sm text-gray-500">No image</div>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="flex gap-3 overflow-x-auto p-3">
          {images.map((img, index) => (
            <button
              key={index}
              onClick={() => setActiveIndex(index)}
              className={clsx(
                "flex-shrink-0 h-20 w-20 rounded-lg overflow-hidden border",
                "transition ring-offset-2",
                activeIndex === index
                  ? "ring-2 ring-yellow-300 border-transparent"
                  : "border-gray-200 hover:ring-1 hover:ring-gray-400"
              )}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.image_url}
                alt={`${name} ${index + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
