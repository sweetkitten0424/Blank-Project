using System;
using System.Web;
using System.Web.Routing;
using SynergyClone.App_Start;

namespace SynergyClone
{
    public class Global : HttpApplication
    {
        protected void Application_Start(object sender, EventArgs e)
        {
            RouteConfig.RegisterRoutes(RouteTable.Routes);
            // TODO: Additional configuration initialization if needed
        }
    }
}