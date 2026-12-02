import { useEffect, useState } from "react";
import Hero from "../components/home/Hero";
import CategoryTiles from "../components/home/CategoryTiles";
import FeaturedProducts from "../components/home/FeaturedProducts";
import TestimonialCarousel from "../components/home/TestimonialCarousel";
import { getCatalogo } from "../services/catalogo";
import { testimonios } from "../data/products";

export default function Home() {
  const [destacados, setDestacados] = useState([]);

  useEffect(() => {
    getCatalogo()
      .then((data) => {
        const masVendidos = [...data].sort(
          (a, b) => b.total_vendido - a.total_vendido || new Date(b.fecha_registro) - new Date(a.fecha_registro)
        );
        setDestacados(masVendidos.slice(0, 4));
      })
      .catch(() => setDestacados([]));
  }, []);

  return (
    <>
      <Hero />
      <CategoryTiles />
      {destacados.length > 0 && <FeaturedProducts products={destacados} />}
      <TestimonialCarousel testimonios={testimonios} />
    </>
  );
}