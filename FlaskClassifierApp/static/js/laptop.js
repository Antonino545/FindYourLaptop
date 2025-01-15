class Laptop {
    constructor({
                    title = 'N/A',
                    images = '',
                    score = 0,
                    CPU = 'N/A',
                    RAM = 'N/D',
                    DiskCapacity = 'N/D',
                    GPU = 'N/D',
                    DedicatedGPU = false,
                    ScreenSize = 'N/D',
                    Resolution = 'N/D',
                    OS = 'N/D',
                    Brand = 'N/D',
                    Year = 0,
                    ItemWeight = 'N/D',
                    LaptopMeasurements = 'N/D',
                    Touchscreen = false,
                    Category = 'N/D',
                    asin = '',
                    price = 0
                } = {}) {
        this.title = title;
        this.images = images;
        this.score = score;
        this.CPU = CPU;
        this.RAM = RAM;
        this.DiskCapacity = DiskCapacity;
        this.GPU = GPU;
        this.DedicatedGPU = DedicatedGPU;
        this.ScreenSize = ScreenSize;
        this.Resolution = Resolution;
        this.OS = OS;
        this.Brand = Brand;
        this.Year = Year;
        this.ItemWeight = ItemWeight;
        this.LaptopMeasurements = LaptopMeasurements;
        this.Touchscreen = Touchscreen;
        this.Category = Category;
        this.asin = asin;
        this.price = price
    }
}