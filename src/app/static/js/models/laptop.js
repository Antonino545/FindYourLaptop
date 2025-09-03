class Laptop {
  constructor({
    Title = "N/A",
    Images = "",
    Score = 0,
    CPU = "N/A",
    RAM = "N/D",
    Storage = "N/D",
    GPU = "N/D",
    DedicatedGPU = false,
    ScreenSize = "N/D",
    Resolution = "N/D",
    OS = "N/D",
    Brand = "N/D",
    Year = 0,
    ItemWeight = "N/D",
    ItemWeightKg = "N/D",
    LaptopMeasurements = "N/D",
    Touchscreen = false,
    Category = "N/D",
    Price = 0, 
    Store = "N/A",
    Product_code = "N/A",
    Affiliate_link = "N/A",
    Convertible= false,
      
  } = {}) {
    this.Title = Title;
    this.Images = Images;
    this.Score = Score;
    this.CPU = CPU;
    this.RAM = RAM;
    this.Storage = Storage;
    this.GPU = GPU;
    this.DedicatedGPU = DedicatedGPU;
    this.ScreenSize = ScreenSize;
    this.Resolution = Resolution;
    this.OS = OS;
    this.Brand = Brand;
    this.Year = Year;
    this.ItemWeight = ItemWeight;
    this.ItemWeightKg = ItemWeightKg;
    this.LaptopMeasurements = LaptopMeasurements;
    this.Touchscreen = Touchscreen;
    this.Category = Category;
    this.Price= Price;
    this.Store = Store;
    this.Product_code = Product_code;
    this.Affiliate_link = Affiliate_link;
    this.Convertible = Convertible;
  }
}
