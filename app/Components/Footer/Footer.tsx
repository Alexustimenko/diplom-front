import Link from "next/link";
import Image from "next/image";

const Footer : React.FC = () => {
    return (
        <footer className="w-full bg-gray-400">
            <div className="mx-auto flex max-w-5xl flex-col gap-4 px-10 py-8 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-base leading-relaxed text-black sm:max-w-[70%]">
                    Clerk
                </p>
                <div className="flex gap-3 self-start sm:self-auto">
                    <Link href="#" target="_blank" rel="noopener noreferrer">
                        <Image src="" alt="" width={32} height={32} />
                    </Link>
                    <Link href="#" target="_blank" rel="noopener noreferrer">
                        <Image src="" alt="" width={32} height={32} />
                    </Link>
                    <Link href="#" target="_blank" rel="noopener noreferrer">
                        <Image src="" alt="" width={32} height={32} />
                    </Link>
                </div>
            </div>
        </footer>
    )
}
export default Footer