import Footer from "@/app/Components/Footer/Footer";
import Header from "@/app/Components/Header/Header";
import ProductForm from "@/app/Components/ProductForm/ProductForm";
export default function ProductPageWrapper({params}:{params:{id:string}}) {
    const {id} = params
    return (
        <main>
            <Header />
            <ProductForm />
            <Footer />
        </main>
    )
}