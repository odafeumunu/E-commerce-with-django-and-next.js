import { FC } from "react";
import { motion } from "framer-motion";

const Loading: FC = () => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Brand / Logo */}
      <motion.div
        className="text-2xl font-extrabold text-orange-500 mb-8"
        animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}>
        ShopEase
      </motion.div>

      {/* Animated Dots */}
      <div className="flex space-x-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 bg-orange-500 rounded-full"
            animate={{ y: [0, -15, 0] }}
            transition={{ duration: 0.6, delay: i * 0.2, repeat: Infinity }}
          />
        ))}
      </div>
    </div>
  );
};

export default Loading;
